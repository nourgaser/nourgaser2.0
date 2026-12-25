#!/bin/sh
# The ngxos engine must not know the site or any theme. Fails if it imports them
# or names the CMD theme. Run from the repo root.
bad=$(grep -rnE "from '(\.\./)+(site|themes)/|themes/cmd|CMD Hero|cmdherofights" src/lib/ngxos src/components/svelte/ngxos 2>/dev/null)
if [ -n "$bad" ]; then echo "$bad"; echo "engine boundary broken"; exit 1; fi
echo "engine boundary ok"
