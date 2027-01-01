"""Boot a disposable iPad simulator, inject the local Debug probe and remove only that device."""
import filecmp
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import time

root=Path(__file__).resolve().parents[1]
name=json.loads((root/"project.json").read_text())["name"]
version=json.loads((root/"package.json").read_text())["version"]
release=f"{name} v{version}"
app_id="app.genetics.interactivebook"
shots=root/".local/simulator"
shots.mkdir(parents=True,exist_ok=True)
archive=root/"outputs"/release/(release+".swiftpm.zip")

def run(*args,cwd=root,seconds=90,check=True,silent=False):
    task=subprocess.run([str(x) for x in args],cwd=cwd,check=check,timeout=seconds,
        stdout=subprocess.PIPE if silent else None,text=True)
    return task.stdout.strip() if silent else task.returncode

def sim(*args,**kw):
    return run("xcrun","simctl",*args,**kw)

def equal_files(a,b):
    files={p.relative_to(a) for p in a.rglob("*") if p.is_file()}
    assert files=={p.relative_to(b) for p in b.rglob("*") if p.is_file()}
    assert all(filecmp.cmp(a/p,b/p,shallow=False) for p in files)
    print("资源核对通过",len(files),flush=True)

if __name__=="__main__":
    assert archive.is_file()
    xcodegen = os.getenv("XCODEGEN") or shutil.which("xcodegen")
    if xcodegen is None:
        cached=root/".local/xcodegen/2.49.1/bin/xcodegen"
        if cached.is_file(): xcodegen=str(cached)
    if not xcodegen: raise RuntimeError("需安装 XcodeGen 或以 XCODEGEN 指向本机命令")
    with tempfile.TemporaryDirectory(prefix="kgene-simulator-") as work:
        dest=Path(work)
        source=dest/(release+".swiftpm")
        run("unzip","-q",archive,"-d",dest)
        shutil.copy2(root/"verification/Simulator.swift",source/"Simulator.swift")
        sys_id=sim("create",release,"com.apple.CoreSimulator.SimDeviceType.iPad-A16",silent=True)
        assert re.fullmatch("[0-9A-Fa-f-]{36}",sys_id)
        try:
            print("编译本次验证使用的独立模拟器版本",flush=True)
            run("xcodebuild","-quiet","-jobs","2","-scheme","Kgene","-configuration","Debug",
                "-destination","platform=iOS Simulator,id="+sys_id,"-derivedDataPath",dest/"derived",
                "build",seconds=480,cwd=source)
            app=dest/"derived/Build/Products/Debug-iphonesimulator/Kgene.app"
            equal_files(app/"Web",source/"Web")
            ui=dest/"ui"
            shutil.copytree(root/"verification/ui",ui)
            run(xcodegen,"generate",cwd=ui)
            test=["xcodebuild","-quiet","-jobs","2","-project",ui/"KgeneValidation.xcodeproj",
                 "-scheme","KgeneValidation","-configuration","Debug","-destination","platform=iOS Simulator,id="+sys_id,
                 "-derivedDataPath",dest/"UITests","-parallel-testing-enabled","NO"]
            run(*test,"build-for-testing",seconds=420)
            print("启动临时 iPad 模拟器",flush=True)
            sim("boot",sys_id)
            sim("bootstatus",sys_id,seconds=195,silent=True)
            sim("install",sys_id,app,seconds=300)
            data=Path(sim("get_app_container",sys_id,app_id,"data",silent=True))
            for stage,n in [("first",5),("resume",10),("portrait",11)]:
                result_path=data/"Documents"/("Kgene-"+stage+".txt")
                if stage!="first":sim("terminate",sys_id,app_id)
                sim("launch",sys_id,app_id,"--check-"+stage,seconds=100)
                for _ in range(260):
                    if result_path.exists() and result_path.stat().st_size>0:break
                    time.sleep(.25)
                sim("io",sys_id,"screenshot",shots/(stage+".png"),check=False)
                if not result_path.exists():raise RuntimeError("未收到模拟器结果 "+stage)
                raw=result_path.read_text()
                if raw.startswith("FAIL"):raise RuntimeError(raw[:920])
                result=json.loads(raw)
                print(json.dumps(result,ensure_ascii=False),flush=True)
                assert result["stage"]==stage and len(result["checks"])==n

                assert min(result["height"],result["width"])>=600
                assert "本地课程" in result["mode"]
            print("启动 XCUI 屏幕旋转与真实控件点击验证",flush=True)
            bundle=dest/"result.xcresult"
            result=run(*test,"-resultBundlePath",bundle,"test-without-building",seconds=420,check=False)
            if bundle.is_dir():
                run("xcrun","xcresulttool","export","attachments","--path",bundle,
                    "--output-path",shots/("suite-"+str(int(time.time()))),check=False)
                summary=json.loads(run("xcrun","xcresulttool","get","test-results","summary","--path",bundle,silent=True))
                print("界面测试通过",summary.get("passedTests"),"失败",summary.get("failedTests"),flush=True)
                if summary["failedTests"]:print(json.dumps(summary.get("testFailures",[]),ensure_ascii=False)[:1200],flush=True)
                assert summary["passedTests"]>=1 and not summary["failedTests"]
            assert result==0 and bundle.is_dir(),"XCUI 未通过"
        finally:
            try:sim("shutdown",sys_id,seconds=120,check=False)
            finally:sim("delete",sys_id,seconds=120)
        print("模拟器已移除，横竖屏、重启读档、判题、课件与复习验证通过。")
