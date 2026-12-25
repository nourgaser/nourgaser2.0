import random,sys
seed=int(sys.argv[1]); c1=sys.argv[2]; c2=sys.argv[3]
r=random.Random(seed)
acts={'1':['/sword_attack']*6+['/hunker_down','/use_potion','/chaarge!','/chaarge!'],
'2':['/shoot_energy']*4+['/build_energy']*3+['/shoot_fireball']*2+['/unleash_energy','/hunker_down'],
'3':['/dagger_stab']*7+['/hunker_down'],
'4':['/do_nothing','/destroy_armor','/destroy_magicres','/bodyslam','/bodyslam','/regen_res','/throw_rock','/throw_rock'],
'5':['/fire_handgun']*3+['/mind_invasion']*4+['/break_magicres']*2+['/hunker_down','/reveal_enemy']}
junk=['/stats','/battle_log','/help','/foo','banana','/stats','x','?!','/reveal_enemy']
def cls_tok(c):
    if c=='6': return r.choice(['6','random','(6)'])
    names={'1':'Warrior','2':'Mage','3':'Rogue','4':'Tank','5':'Psychic'}
    return r.choice([c,'('+c+')',names[c],names[c].lower()])
lines=[]
lines.append(r.choice(['n','N','no','y','maybe','n']))
if lines[-1] in('y',): lines.append('x')
lines.append('x') if lines[-1]=='maybe' else None
if lines[0]=='maybe': lines[1:]=['n']
lines.append(r.choice(['Bob','Alice','Zed',"Bob Smith"]))
lines.append(cls_tok(c1))
lines.append('x')
lines.append(r.choice(['Carol','Dan Brown','Eve']))
lines.append(r.choice([cls_tok(c2)]*3+['zzz\n'+cls_tok(c2)+'\n'+cls_tok(c2)]))
lines.append('x'); lines.append('x')
allc=list(set([c1,c2])-{'6'}) or ['1']
if '6' in (c1,c2): allc=['1','2','3','4','5']
import os
ALT=os.environ.get('ALT')
for i in range(4000):
    k=r.random()
    if ALT:
        lines.append(r.choice(acts[r.choice(allc)] + (junk[:3] if r.random()<0.1 else []))); lines.append('x'); continue
    if k<0.15: lines.append(r.choice(junk))
    elif k<0.25: lines.append('x')
    else: lines.append(r.choice(acts[r.choice(allc)]))
lines += ['n']*3
print('\n'.join(lines)+'\n',end='')
