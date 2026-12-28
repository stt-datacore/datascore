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

if [[ "$1" == "--only-meta" || "$2" == "--only-meta" || "$3" == "--only-meta" ]]; then
    npm run shipcalc-fresh-meta
elif [[ "$1" == "--only-cache" || "$2" == "--only-cache" || "$3" == "--only-cache" ]]; then
    npm run shipcalc-fresh-cache
else
    npm run shipcalc-fresh
fi
if [[ "$1" == "--nochange" || "$2" == "--nochange" || "$3" == "--nochange" ]]; then
    npm run nc-calc
else
    npm run calc
fi
npm run eventstats
zip -X -r ./battle.zip ./ship_battle_caches && mv ./battle.zip ../scripts/data
zip -X ./meta.zip ./battle_meta_cache.json && mv ./meta.zip ../scripts/data
cp ./battle_meta_cache.json ../scripts/data/battle_metas.json
if [[ "$1" == "--nocommit" || "$2" == "--nocommit" ]]; then
    exit 0;
fi
cd ../scripts
git add .
git commit . -m "battle run cache regeneration"
git push
cd ../website
git add .
git commit . -m "battle run cache regeneration"
git push
cd ../tal-shiar
./pubcrew.sh
cd ../datascore

