#!/usr/bin/env python3
"""Rebuild the verified Cleran 3.9.615 package without replacing the live feed."""
import argparse, copy, hashlib, io, json, pathlib, struct, subprocess, tempfile, zipfile
BASE_SHA='75002b1fc8b7efc23144674ea70ae91546b6260391114c771fddc63c5399ad71'
VERSION='3.9.616'
FILES=['main.js','gib-sgk-documents.js','gib-pdf-cache.js']
HERE=pathlib.Path(__file__).resolve().parent
def sha(b): return hashlib.sha256(b).hexdigest()
def unpack_header(data):
    a,b,c,n=struct.unpack_from('<IIII',data)
    if a!=4 or b!=c+4 or n>c: raise ValueError('Invalid ASAR header')
    return json.loads(data[16:16+n]), 8+b
def get_file(data, header, base, name):
    m=header
    for p in name.split('/'): m=m['files'][p]
    if m.get('unpacked') or 'offset' not in m: raise ValueError(f'{name}: not packed')
    b=data[base+int(m['offset']):base+int(m['offset'])+int(m['size'])]
    if len(b)!=m['size'] or m.get('integrity',{}).get('hash')!=sha(b): raise ValueError(f'{name}: integrity mismatch')
    return b
def update(data,header,base,changes):
    body=bytearray(data[base:]); header=copy.deepcopy(header)
    for name,b in changes.items():
        m=header
        for p in name.split('/'): m=m['files'][p]
        block=m.get('integrity',{}).get('blockSize',4194304)
        m.update(size=len(b),offset=str(len(body)),integrity={'algorithm':'SHA256','hash':sha(b),'blockSize':block,'blocks':[sha(b[i:i+block]) for i in range(0,len(b),block)] or [sha(b'')]})
        body.extend(b)
    h=json.dumps(header,ensure_ascii=False,separators=(',',':')).encode(); pad=(-len(h))%4
    return struct.pack('<IIII',4,8+len(h)+pad,4+len(h)+pad,len(h))+h+b'\0'*pad+body
def main():
    a=argparse.ArgumentParser()
    a.add_argument('--base-dir',type=pathlib.Path,required=True,help='Directory containing existing app_asar.part0/1/2')
    a.add_argument('--out',type=pathlib.Path,required=True)
    a.add_argument('--sign-key',type=pathlib.Path,help='Existing publisher signing key on your local machine; never upload it.')
    args=a.parse_args(); out=args.out.resolve(); out.mkdir(parents=True,exist_ok=True)
    zipped=b''.join((args.base_dir/f'app_asar.part{i}').read_bytes() for i in range(3))
    if sha(zipped)!=BASE_SHA: raise SystemExit('Base SHA mismatch; refusing to modify another version.')
    with zipfile.ZipFile(io.BytesIO(zipped)) as z: data=z.read('app.asar')
    header,base=unpack_header(data)
    package=get_file(data,header,base,'package.json')
    if json.loads(package)['version']!='3.9.615': raise SystemExit('Base version mismatch')
    with tempfile.TemporaryDirectory() as temp:
        root=pathlib.Path(temp);(root/'patched').mkdir()
        for name in FILES: (root/'patched'/name).write_bytes(get_file(data,header,base,name))
        # Diff paths are a/current/... and b/patched/...; strip two path prefixes.
        subprocess.run(['git','apply','--check','-p2','--directory=patched',str(HERE/'robot-3.9.616.patch')],cwd=root,check=True)
        subprocess.run(['git','apply','-p2','--directory=patched',str(HERE/'robot-3.9.616.patch')],cwd=root,check=True)
        for name in FILES: subprocess.run(['node','--check',str(root/'patched'/name)],check=True)
        subprocess.run(['node',str(HERE/'test_robot.cjs')],cwd=root,check=True)
        changes={name:(root/'patched'/name).read_bytes() for name in FILES}
        changes['package.json']=package.replace(b'"version": "3.9.615"',b'"version": "3.9.616"',1)
        if json.loads(changes['package.json'])['version']!=VERSION: raise SystemExit('Could not update version')
        built=update(data,header,base,changes)
    h2,b2=unpack_header(built)
    for name,b in changes.items(): assert get_file(built,h2,b2,name)==b
    candidate=out/f'Cleran_{VERSION}_Robot_Release_Candidate.zip'
    with zipfile.ZipFile(candidate,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:z.writestr('app.asar',built)
    payload=candidate.read_bytes()
    print('Candidate:',candidate,'SHA256:',sha(payload))
    if not args.sign_key:
        print('UNSIGNED: live feed untouched; original publisher signature required.');return
    # Existing publisher key only; verify signature with unchanged embedded public key.
    js="""const fs=require('fs'),c=require('crypto');const data=fs.readFileSync(process.argv[1]);const sig=c.sign(null,data,fs.readFileSync(process.argv[2]));const pub='-----BEGIN PUBLIC KEY-----\\nMCowBQYDK2VwAyEAFnD1H5zLW8FlQIIbzwuOY4KK8e46ZU+aROVRw4ALwVk=\\n-----END PUBLIC KEY-----\\n';if(!c.verify(null,data,c.createPublicKey(pub),sig))throw Error('Wrong publisher key');process.stdout.write(sig.toString('base64'));"""
    sig=subprocess.check_output(['node','-e',js,str(candidate),str(args.sign_key.resolve())],text=True)
    parts=[]
    for i,start in enumerate(range(0,len(payload),22000000)):
        name=f'app_asar.part{i}';(out/name).write_bytes(payload[start:start+22000000]);parts.append('https://raw.githubusercontent.com/mrfatihkurt/Cleran-update/main/'+name)
    feed={'version':VERSION,'sha256':sha(payload),'parts':parts,'notes':'GİB Robot: sayfalama, belge kimliği, firma/VKN ve SGK indirme doğrulama düzeltmeleri','mandatory':False,'sig':sig}
    (out/'latest.json').write_text(json.dumps(feed,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print('SIGNED candidate feed created. Windows/live GIB acceptance test before publishing all parts + latest.json atomically.')
if __name__=='__main__':main()
