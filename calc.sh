#!/bin/bash
cd ../website
git checkout master
git pull --no-rebase

cd ../datascore
rm -rf ./ship_battle_caches
rm ./battle_run_cache.json
rm ./battle_meta_cache.json
unzip ../scripts/data/battle.zip
unzip ../scripts/data/meta.zip
npm run precalculate
yarn tsc --project ./tsconfig.node.json && node build/datascore/scripts/shipcalc.js $1 $2
npm run calc
npm run eventstats
zip -X -r ./battle.zip ./ship_battle_caches && mv ./battle.zip ../scripts/data
zip -X ./meta.zip ./battle_meta_cache.json && mv ./meta.zip ../scripts/data
cp ./battle_meta_cache.json ../scripts/data/battle_metas.json
if [ "$1" == "--sync" ]; then
    cd ../scripts
    git add .
    git commit . -m "Re-Calculation"
    git push
    cd ../website
    git add .
    git commit . -m "Re-Calculation"
    git push
    cd ../tal-shiar
    ./pubcrew.sh
    cd ../datascore
fi
