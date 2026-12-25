import sys,re,subprocess,os
def norm(b):
    s=b.decode('utf8','replace')
    ev=[];i=0;text=''
    for m in re.finditer(r'\x01(\d+)\x02|\x03|[^\x01\x03]+',s):
        t=m.group(0)
        if t[0]=='\x01':
            if text: ev.append(('T',text));text=''
            if ev and ev[-1][0]=='S': ev[-1]=('S',ev[-1][1]+int(m.group(1)))
            else: ev.append(('S',int(m.group(1))))
        elif t=='\x03':
            if text: ev.append(('T',text));text=''
            ev.append(('C',))
        else: text+=t
    if text: ev.append(('T',text))
    return ev
bun=os.path.expanduser('~/.bun/bin/bun')
ok=bad=0; eofs=0
classes=['1','2','3','4','5','6']
n=0
res=[]
for c1 in classes:
  for c2 in classes:
    for rep in range(int(sys.argv[1])):
      seed=n*7919+rep; n+=1
      inp=subprocess.run(['python3','gen.py',str(seed),c1,c2],capture_output=True,text=True).stdout
      open('in.txt','w').write(inp)
      env=dict(os.environ,T0=str(1700000000+seed*13),VMS=str((seed*379)%1000))
      a=subprocess.run(['timeout','20','nice','./game_shim'],stdin=open('in.txt'),capture_output=True,env=env).stdout
      b=subprocess.run(['nice','timeout','60',bun,'runner.ts','in.txt'],capture_output=True,env=env)
      b=b.stdout
      open('allnative.txt','ab').write(a)
      na,nb=norm(a),norm(b)
      if b.endswith(b'<<EOF>>'): eofs+=1
      if na==nb: ok+=1
      else:
        bad+=1
        open(f'fail_{seed}_a.txt','wb').write(a);open(f'fail_{seed}_b.txt','wb').write(b);open(f'fail_{seed}_in.txt','w').write(inp)
        print('MISMATCH',seed,c1,c2,len(a),len(b))
print('ok',ok,'bad',bad,'eof',eofs)
