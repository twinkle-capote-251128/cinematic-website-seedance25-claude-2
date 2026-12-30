cd "$1"
[ -f 7b-end-1440.jpg ] && ffmpeg -y -loglevel error -i 1-hero-1440.jpg -i 2-midscroll-1440.jpg -i 3-interlude-half-1440.jpg -i 3b-interlude-open-1440.jpg -i 4-transition-1440.jpg -i 5-carousel-1440.jpg -filter_complex "[0][1]hstack[a];[2][3]hstack[b];[4][5]hstack[c];[a][b][c]vstack=3,scale=1900:-1" d1.jpg
[ -f 7b-end-1440.jpg ] && ffmpeg -y -loglevel error -i 5b-spin-1440.jpg -i 6-tour-1440.jpg -i 7-close-1440.jpg -i 7b-end-1440.jpg -filter_complex "[0][1]hstack[a];[2][3]hstack[b];[a][b]vstack,scale=1900:-1" d2.jpg
[ -f 7b-end-390.jpg ] && ffmpeg -y -loglevel error -i 1-hero-390.jpg -i 2-midscroll-390.jpg -i 3-interlude-half-390.jpg -i 4-transition-390.jpg -i 5-carousel-390.jpg -i 6-tour-390.jpg -i 7-close-390.jpg -filter_complex "hstack=7,scale=1960:-1" m.jpg
true
