# Checks the grammar and types of all the game code against ue.h, a stand-in that only declares the parts of Unreal used here.
# Not a real build: it cannot know what the engine really does. Nothing printed means nothing found.
cd "$(dirname "$0")"; W=$(mktemp -d); cp ue.h $W; cp -r ../../Source/Crosstown $W/s; cd $W
python3 - <<'P'
import re,glob,os
for f in glob.glob('s/*.h')+glob.glob('s/*.cpp'):
    t=open(f).read(); t=re.sub(r'USTRUCT\(\)\nstruct (\w+)\n\{\n\tGENERATED_BODY\(\)',r'struct \1\n{',t); cls=re.findall(r'^class CROSSTOWN_API (\w+) : public (\w+)',t,re.M); it=iter(cls)
    t=re.sub(r'GENERATED_BODY\(\)',lambda m:(lambda c:f'typedef {c[1]} Super; public: static UClass* StaticClass();')(next(it)),t)
    for h in re.findall(r'#include "([^"]+)"',t):
        if not os.path.exists('s/'+h): os.makedirs(os.path.dirname('inc/'+h) or 'inc',exist_ok=True); open('inc/'+h,'w').write('#include "ue.h"\n')
    open(f,'w').write(t)
P
for f in s/*.cpp; do clang++ -std=c++20 -fsyntax-only -ferror-limit=0 -fno-ms-extensions -Wall -Wshadow -Wno-mismatched-tags -Wno-unused-function -Wno-undefined-var-template -Wno-inconsistent-missing-override -Wno-overloaded-virtual  -include ue.h -I. -Iinc -Is $f 2>&1 | grep -E "error|warning" | grep -v "linkage\|generated"; done; rm -rf $W
