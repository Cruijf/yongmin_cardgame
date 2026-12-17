#!/bin/bash
# 빠른 시뮬 요약: tools/q.sh <라벨> [판수]
node tools/sim.mjs ${2:-300} > /tmp/q.json && node -e "
const o=JSON.parse(require('fs').readFileSync('/tmp/q.json'));
console.log('$1','선공',(o.first*100).toFixed(1),JSON.stringify(o.factionAvg),Object.entries(o.pairs).map(([k,v])=>k+' '+(v.aRate*100).toFixed(1)).join(' | '))"
