import sys,os; src=open('/tmp/cmp.py').read().split("def pair")[0]; exec(src)
N=['광선검','광선 채찍','돌주먹','냉각총','저격총','마법']; F=[]
for i in range(46):
    I=Image.new('RGB',(420*3,390*2),'#231a33')
    for c in range(6): I.paste(Image.open(f'/tmp/pg/{c}_{i:02d}.png').convert('RGB'),((c%3)*420,(c//3)*390))
    d=ImageDraw.Draw(I)
    for c in range(6): text(d,(c%3)*420+14,(c//3)*390+376,N[c],34)
    F.append(I.resize((840,520),Image.LANCZOS))
O='/mnt/project-files/galaxy-bowl/shots/공격포즈-움직임.gif'
M=Image.new('RGB',(840,1560)); [M.paste(F[k],(0,520*j)) for j,k in enumerate((14,20,30))]; pal=M.quantize(230)
Q=[f.quantize(palette=pal,dither=0) for f in F]; Q[0].save(O,save_all=True,append_images=Q[1:]+[Q[-1]]*8,duration=50,loop=0,optimize=False); print(os.path.getsize(O)//1024)
W=Image.new('RGB',(840*2,520*3)); [W.paste(F[i],((j%2)*840,(j//2)*520)) for j,i in enumerate((5,9,14,20,28,44))]; W.save('/tmp/gs.png')
