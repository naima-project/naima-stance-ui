#!/bin/sh
# Checks every property of <machine>/model/properties on the machine's control (mCRL2 202607.0):
#   sh src/lib/machines/check.sh draggable pannable auth      (no argument: all three)
# The control alone is linearised (its inputs are free) and each formula is checked with lps2pbes and pbessolve;
# each machine's no-deadlock formula says where it may end.
set -e
here="$(cd "$(dirname "$0")" && pwd)"
[ $# -gt 0 ] || set -- draggable pannable auth
status=0
for m in "$@"; do
  work="$(mktemp -d)"
  cat "$here/$m/model/core.mcrl2" "$here/$m/model/codegen-init.mcrl2" > "$work/system.mcrl2"
  mcrl22lps -q "$work/system.mcrl2" "$work/system.lps"
  lps2lts -q "$work/system.lps" "$work/system.lts"
  echo "$m: $(ltsinfo "$work/system.lts" 2>&1 | grep -E 'states|transitions' | tr '\n' ' ')"
  for f in "$here/$m"/model/properties/*.mcf; do
    lps2pbes -q -f "$f" "$work/system.lps" "$work/prop.pbes"
    r=$(pbessolve -q "$work/prop.pbes")
    echo "$m/$(basename "$f" .mcf): $r"
    [ "$r" = "true" ] || status=1
  done
  rm -rf "$work"
done
exit $status
