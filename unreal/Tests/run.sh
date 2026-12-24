#!/bin/sh
# Checks the C++ rules against the original game, move for move.
cd "$(dirname "$0")" && T=$(mktemp -d) && node ../ArtTools/stories.js && g++ -O1 -std=c++20 -Wall -Wextra -Wno-misleading-indentation -o $T/t rules_test.cpp ../Source/Crosstown/Core/Ct*.cpp && node compare.js moves > $T/m && node compare.js > $T/b && $T/t < $T/m > $T/a && diff $T/a $T/b > $T/d && echo "same as the original: $(wc -l < $T/m) moves" || { head -12 $T/d | cut -c1-600; exit 1; }
