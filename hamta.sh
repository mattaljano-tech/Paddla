set -e
sudo apt-get update -qq && sudo apt-get install -y -qq osmium-tool
mkdir -p ut
for land in $(jq -r 'keys[]' lador.json); do
  curl -fsSL --retry 5 --retry-delay 20 -o /tmp/l.pbf https://download.geofabrik.de/$(jq -r ".\"$land\".url" lador.json)-latest.osm.pbf || { echo "FEL $land"; continue; }
  ls -la /tmp/l.pbf
  jq "{directory:\"/tmp\",extracts:[.\"$land\".rutor|to_entries[]|{output:(\"x_\"+.key+\".pbf\"),bbox:.value}]}" lador.json > /tmp/k.json
  osmium extract -s smart -S types=any --overwrite -c /tmp/k.json /tmp/l.pbf; rm /tmp/l.pbf
  for t in $(jq -r ".\"$land\".rutor|keys[]" lador.json); do
    osmium tags-filter --overwrite -o /tmp/f.pbf /tmp/x_$t.pbf nwr/natural=water nwr/waterway nwr/landuse=reservoir nwr/tourism=camp_site,wilderness_hut,camp_pitch,picnic_site nwr/amenity=shelter,drinking_water,parking nwr/leisure=firepit,slipway nwr/canoe nwr/whitewater nwr/portage nwr/lock nwr/man_made=dam n/place r/route=canoe
    osmium export --overwrite -u type_id -f geojsonseq -o /tmp/f.seq /tmp/f.pbf
    gzip -9 -c /tmp/f.seq > ut/$t.seq.gz
    osmium tags-filter --overwrite -f opl -o /tmp/r.opl /tmp/x_$t.pbf r/route=canoe; grep '^r' /tmp/r.opl | gzip -9 > ut/$t.rel.gz || true
    echo $t $(wc -l < /tmp/f.seq) $(stat -c %s ut/$t.seq.gz) rel $(zcat ut/$t.rel.gz | wc -l)
  done; rm -f /tmp/x_*.pbf
done
