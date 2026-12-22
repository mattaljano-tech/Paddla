# $1 m|d  $2 bredd  $3 höjd  $4 mobil|dator  — ny 3D-scen och nytt läger (37,3–58 s) klipps in i den färdiga filmen
cd /tmp/iv
G3=i3$1_ny python3 film.py r $2 $3 37.3 58 ny3$1.mp4 16 &&
ffmpeg -v error -y -i intro-${4}60.mp4 -i ny3$1.mp4 -filter_complex "[0:v]trim=start_frame=0:end_frame=2238,setpts=PTS-STARTPTS,fps=60[a];[1:v]setpts=PTS-STARTPTS,fps=60[b];[0:v]trim=start_frame=3096,setpts=PTS-STARTPTS,fps=60[c];[a][b][c]concat=n=3:v=1,format=yuv420p[v]" -map "[v]" -an -c:v libx264 -crf 28 -preset slow -maxrate 3500k -bufsize 7000k -movflags +faststart klar-$4.mp4
