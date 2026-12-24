#!/bin/sh
# Checks the C++ rules against the original game, number for number.
cd "$(dirname "$0")" && T=$(mktemp -d) && g++ -std=c++20 -Wall -Wextra -o $T/t rules_test.cpp ../Source/Crosstown/Core/CtRules.cpp && $T/t > $T/a && node compare.js > $T/b && diff $T/a $T/b > $T/d && echo "same as the original: $(wc -l < $T/a) lines" || { head -8 $T/d; exit 1; }
