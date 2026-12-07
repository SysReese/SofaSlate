"""Sign with the official SDK and a profile created by Samsung Certificate Manager."""
from pathlib import Path
import json
import os
import subprocess
import xml.etree.ElementTree as XML
import zipfile
from font_assets import write_widget_archive

ROOT = Path(__file__).resolve().parents[1]


def package_windows():
    config_path = ROOT / '.local/build.json'
    if not config_path.exists():
        raise SystemExit('Missing private SDK/signing configuration: .local/build.json')
    config = json.loads(config_path.read_text(encoding='utf-8-sig'))
    sdk = Path(config['sdk'])
    profile_path = Path(config['profiles'])
    profile_name = config['profile']
    if not profile_path.is_file():
        raise SystemExit('Complete the Samsung certificate wizard before packaging.')
    profiles = XML.parse(profile_path).getroot()
    if not any(p.get('name') == profile_name for p in profiles.iter('profile')):
        raise SystemExit('The requested Samsung certificate profile has not been created.')
    java = sdk / 'jdk/bin/java.exe'
    cli_dir = sdk / 'tools/ide/bin'
    lib = sdk / 'tools/ide/lib-ncli'
    if not java.is_file() or not lib.is_dir():
        raise SystemExit('Official Tizen SDK is incomplete.')
    # The same entry point/classpath as tizen.bat, without a shell or command-line passwords.
    classpath = os.pathsep.join(str(p) for p in [sdk / 'tools/ide/conf-ncli', *sorted(lib.iterdir()), sdk / 'library/sdk-utils-core.jar'])
    command = [str(java), '-Dlog4j.configurationFile=log4j-progress.xml',
               '-Djava.library.path=' + str(lib / 'spawner'), '-cp', classpath,
               'org.tizen.ncli.ide.shell.Main']

    def run(*args):
        try:
            result = subprocess.run(command + list(args) + ['--current-workspace-path', str(ROOT)],
                                    cwd=cli_dir, stdin=subprocess.DEVNULL, capture_output=True,
                                    text=True, timeout=90)
        except subprocess.TimeoutExpired:
            raise SystemExit('Signing tool timed out; check the certificate profile/password locally.')
        output = result.stdout + result.stderr
        (ROOT / '.local/signing-last-output.txt').write_text(output, encoding='utf-8')
        if result.returncode:
            raise SystemExit('Official SDK command failed. Private diagnostics: .local/signing-last-output.txt')
        return output

    manifest = XML.parse(ROOT / 'app/config.xml').getroot()
    app_id = manifest.find('{http://tizen.org/ns/widgets}application').get('id')
    if app_id != config['app_id']:
        raise SystemExit('Manifest does not match the private installation identity.')
    run('cli-config', 'default.profiles.path=' + str(profile_path))
    dist = ROOT / 'dist'
    dist.mkdir(exist_ok=True)
    unsigned = dist / 'CleanFrame-unsigned.wgt'
    write_widget_archive(unsigned, include_private=False)
    signed_dir = dist / 'signed'
    signed_dir.mkdir(exist_ok=True)
    signed = signed_dir / unsigned.name
    before = signed.stat().st_mtime_ns if signed.exists() else None
    output = run('package', '-t', 'wgt', '-s', profile_name, '-o', str(signed_dir), '--', str(unsigned))
    if 'is created successfully' not in output or not signed.is_file() or signed.stat().st_mtime_ns == before:
        raise SystemExit('SDK did not confirm a fresh signed package. Check private signing diagnostics.')
    with zipfile.ZipFile(signed) as archive:
        if not {'author-signature.xml', 'signature1.xml'}.issubset(archive.namelist()):
            raise SystemExit('Package is missing Samsung signing files.')
        packaged = XML.fromstring(archive.read('config.xml'))
        if packaged.find('{http://tizen.org/ns/widgets}application').get('id') != app_id:
            raise SystemExit('Signed application identity mismatch.')
        if archive.read('main.js') != (ROOT / 'app/main.js').read_bytes():
            raise SystemExit('Signed package does not contain the current launcher.')
    target = dist / 'CleanFrame.wgt'
    target.write_bytes(signed.read_bytes())
    print('Signed widget created: ' + str(target))
