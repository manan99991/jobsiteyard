
lines=open("build_tools.py").read().split("\n")
out=[]
for l in lines:
    if 'data-for="stairs"' in l and 'fld("c-w"' in l: continue
    if 'fld("c-w","Width","10","ft"' in l:
        l=l.replace('data-for="slab footing"','data-for="slab footing stairs"')
    out.append(l)
open("build_tools.py","w").write("\n".join(out))
p=open("build_pickers.py").read().replace("for m in solar_models","for m in SOLAR")
open("build_pickers.py","w").write(p)
