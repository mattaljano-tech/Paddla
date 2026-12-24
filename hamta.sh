set -e
sudo apt-get update -qq && sudo apt-get install -y -qq osmium-tool >/dev/null
mkdir -p ut
git config user.name 'github-actions[bot]'; git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
for land in sweden; do
  for u in https://download.geofabrik.de/europe/sweden-latest.osm.pbf https://download.openstreetmap.fr/extracts/europe/sweden-latest.osm.pbf https://download.geofabrik.de/europe/sweden-latest.osm.pbf; do
    date; echo "$u"; if curl -fsSL --speed-limit 1500000 --speed-time 40 -o /tmp/l.pbf "$u"; then ls -la /tmp/l.pbf; break; fi; rm -f /tmp/l.pbf; done
  date
  osmium tags-filter --no-progress --overwrite -o /tmp/f.pbf /tmp/l.pbf nwr/natural=water nwr/waterway nwr/landuse=reservoir nwr/tourism=camp_site,wilderness_hut,camp_pitch,picnic_site nwr/amenity=shelter,drinking_water,parking nwr/leisure=firepit,slipway nwr/canoe nwr/whitewater nwr/portage nwr/lock nwr/man_made=dam n/place r/route=canoe
  date; rm /tmp/l.pbf; ls -la /tmp/f.pbf; free -m | head -2
  jq "{directory:\"/tmp\",extracts:[.\"$land\".rutor|to_entries[]|{output:(\"x_\"+.key+\".pbf\"),bbox:.value}]}" lador.json > /tmp/k.json
  osmium extract --no-progress -s complete_ways --overwrite -c /tmp/k.json /tmp/f.pbf
  for t in $(jq -r ".\"$land\".rutor|keys[]" lador.json); do
    osmium export --no-progress --overwrite -u type_id -f geojsonseq -o /tmp/f.seq /tmp/x_$t.pbf
    gzip -9 -c /tmp/f.seq > ut/$t.seq.gz
    osmium tags-filter --no-progress --overwrite -R -f opl -o /tmp/r.opl /tmp/x_$t.pbf r/route=canoe; grep '^r' /tmp/r.opl | gzip -9 > ut/$t.rel.gz || true
    echo $t $(wc -l < /tmp/f.seq) $(stat -c %s ut/$t.seq.gz) rel $(zcat ut/$t.rel.gz | wc -l)
  done; rm -f /tmp/x_*.pbf /tmp/f.*
  git add ut && git commit -qm "Underlag $land" && git push -q origin HEAD:prov-bygge
done
