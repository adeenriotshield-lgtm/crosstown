# Compiles the real menu, HUD and run code against shim.h, a small working stand-in for Unreal, and presses random keys through
# whole games. sh run.sh [folder] also writes each screen it sees to folder; draw.py turns those into pictures. Needs python with pillow.
H=$(cd "$(dirname "$0")"; pwd); SRC=$H/../../Source/Crosstown; export SRC; W=$(mktemp -d); cp $H/shim.h $H/main.cpp $W; [ -n "$1" ] && mkdir -p "$1" && O=$(cd "$1"; pwd); cd $W
cp $SRC/Ct*.h $SRC/CtMenus.cpp $SRC/CtHUD.cpp .; sed -i 's/Super::DrawHUD();//' CtHUD.cpp; rm -rf Core; cp -r $SRC/Core .
${PY:-python3} - <<'P'
import re,glob,os
from PIL import ImageFont
for f in glob.glob('*.h')+glob.glob('*.cpp'):
    for h in re.findall(r'#include "([^"]+)"',open(f).read()):
        if not os.path.exists(h) and h not in('runs.inc','adv.h'): os.makedirs(os.path.dirname('inc/'+h) or 'inc',exist_ok=True); open('inc/'+h,'w').write('#include "shim.h"\n')
t=open(''+__import__('os').environ['SRC']+'/CtGameMode.cpp').read()
a=t.index('static int64 Today()'); b=t.index('void ACtGameMode::EnsureWorld()'); c=t.index('/* ---------- runs'); d=t.index('/* ---------- sound')
open('runs.inc','w').write('static const TCHAR* SaveName=TEXT("x");\n'+t[a:b]+t[c:d])
D='/usr/share/fonts/truetype/liberation/'; o=[]
for n in ('LiberationSans-Regular.ttf','LiberationSans-Bold.ttf'):
    F=ImageFont.truetype(D+n,100); o.append('{'+','.join('%.4ff'%(F.getlength(chr(i))/100) if i>31 else '0' for i in range(128))+'}')
open('adv.h','w').write('extern const float Adv[2][128]={'+','.join(o)+'};')
P
for f in main CtMenus CtHUD Core/CtRules Core/CtStories; do g++ -std=c++20 -O1 -g -fsanitize=address,undefined -w -Iinc -I. -include shim.h -c $f.cpp -o $(basename $f).o 2>&1 | grep -E "error|note: cand" | head -20 & done; wait
g++ -fsanitize=address,undefined *.o -o robot 2>&1 | c++filt | grep -oE "undefined reference.*|error.*" | sort -u | head -20
export ASAN_OPTIONS=detect_leaks=0; for i in 1 2 3 4 5 6 7 8; do (./robot $i 60000 $([ $i = 1 ] && echo $O) 2>&1 | head -12) & done; wait; rm -rf $W
