# QA cycle4

SER = symbol error rate (edit distance / truth length; lower is better).

| input | n | final full SER | pitch SER | rhythm SER | audiveris | homr | picked best |
|---|---|---|---|---|---|---|---|
| font-bravura | 20 | 0.002 | 0.001 | 0.002 | 0.085 | 0.008 | 20/20 |
| font-gootville | 20 | 0.006 | 0.006 | 0.002 | 0.054 | 0.008 | 19/20 |
| font-leipzig | 20 | 0.002 | 0.002 | 0.002 | 0.047 | 0.007 | 20/20 |
| font-petaluma | 20 | 0.213 | 0.215 | 0.043 | 0.845 | 0.025 | 15/20 |
| ALL | 80 | 0.056 | 0.056 | 0.012 | 0.258 | 0.012 | 74/80 |

| case | chosen | full SER | pitch | rhythm | key | time | measures t/p | audiveris SER | homr SER |
|---|---|---|---|---|---|---|---|---|---|
| 01_c_major_quarters/font-leipzig | homr | 0.0 | 0.0 | 0.0 | True | True | 8/8 | 0.1667 | 0.0 |
| 01_c_major_quarters/font-bravura | homr | 0.0 | 0.0 | 0.0 | True | True | 8/8 | 0.1667 | 0.0 |
| 01_c_major_quarters/font-gootville | homr | 0.0 | 0.0 | 0.0 | True | True | 8/8 | 0.2083 | 0.0 |
| 01_c_major_quarters/font-petaluma | homr | 0.0 | 0.0 | 0.0 | True | False | 8/8 | 1.0 | 0.0 |
| 02_g_major_eighths/font-leipzig | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0192 | 0.0 |
| 02_g_major_eighths/font-bravura | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0192 | 0.0 |
| 02_g_major_eighths/font-gootville | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0192 | 0.0 |
| 02_g_major_eighths/font-petaluma | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 1.0 | 0.0 |
| 03_f_major_waltz/font-leipzig | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0545 | 0.0 |
| 03_f_major_waltz/font-bravura | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0545 | 0.0 |
| 03_f_major_waltz/font-gootville | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0545 | 0.0 |
| 03_f_major_waltz/font-petaluma | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 1.0 | 0.0 |
| 04_bb_major_bass/font-leipzig | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0204 | 0.0 |
| 04_bb_major_bass/font-bravura | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0204 | 0.0 |
| 04_bb_major_bass/font-gootville | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0204 | 0.0 |
| 04_bb_major_bass/font-petaluma | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.6735 | 0.0 |
| 05_d_major_dotted/font-leipzig | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0111 | 0.0 |
| 05_d_major_dotted/font-bravura | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0556 | 0.0 |
| 05_d_major_dotted/font-gootville | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0111 | 0.0 |
| 05_d_major_dotted/font-petaluma | homr | 0.0111 | 0.0 | 0.0111 | True | False | 16/16 | 0.9556 | 0.0111 |
| 06_eb_major_bass_rests/font-leipzig | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 06_eb_major_bass_rests/font-bravura | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0263 | 0.0 |
| 06_eb_major_bass_rests/font-gootville | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 06_eb_major_bass_rests/font-petaluma | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.4342 | 0.0 |
| 07_a_minor_accidentals/font-leipzig | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0122 | 0.0 |
| 07_a_minor_accidentals/font-bravura | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.1341 | 0.0 |
| 07_a_minor_accidentals/font-gootville | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0488 | 0.0 |
| 07_a_minor_accidentals/font-petaluma | homr | 0.0 | 0.0 | 0.0 | False | False | 16/16 | 0.9024 | 0.0 |
| 08_long_two_page/font-leipzig | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 0.0079 | 0.0 |
| 08_long_two_page/font-bravura | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 0.063 | 0.0 |
| 08_long_two_page/font-gootville | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 0.0591 | 0.0 |
| 08_long_two_page/font-petaluma | audiveris | 0.8307 | 0.8609 | 0.0709 | True | False | 48/47 | 0.8307 | 0.0315 |
| 09_six_eight/font-leipzig | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.1017 | 0.0 |
| 09_six_eight/font-bravura | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.1017 | 0.0 |
| 09_six_eight/font-gootville | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.1017 | 0.0 |
| 09_six_eight/font-petaluma | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 1.0 | 0.0 |
| 10_ab_major_bass_long/font-leipzig | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0242 | 0.0 |
| 10_ab_major_bass_long/font-bravura | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0848 | 0.0 |
| 10_ab_major_bass_long/font-gootville | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0182 | 0.0 |
| 10_ab_major_bass_long/font-petaluma | homr | 0.0121 | 0.0 | 0.0121 | True | True | 32/32 | 0.3152 | 0.0121 |
| 11_band_march_ties/font-leipzig | homr | 0.0 | 0.0 | 0.0 | True | True | 25/25 | 0.0 | 0.0 |
| 11_band_march_ties/font-bravura | homr | 0.0 | 0.0 | 0.0 | True | True | 25/25 | 0.05 | 0.0 |
| 11_band_march_ties/font-gootville | homr | 0.0 | 0.0 | 0.0 | True | True | 25/25 | 0.05 | 0.0 |
| 11_band_march_ties/font-petaluma | homr | 0.0 | 0.0 | 0.0 | True | True | 25/25 | 0.9375 | 0.0 |
| 12_triplets_slurs/font-leipzig | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0273 | 0.0 |
| 12_triplets_slurs/font-bravura | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0182 | 0.0 |
| 12_triplets_slurs/font-gootville | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0091 | 0.0 |
| 12_triplets_slurs/font-petaluma | audiveris | 0.9727 | 1.0 | 0.3455 | False | False | 16/15 | 0.9727 | 0.0909 |
| 13_band_part_mmrest/font-leipzig | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0651 | 0.0 |
| 13_band_part_mmrest/font-bravura | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.1124 | 0.0 |
| 13_band_part_mmrest/font-gootville | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0414 | 0.0 |
| 13_band_part_mmrest/font-petaluma | homr | 0.0355 | 0.0 | 0.0355 | True | True | 32/35 | 0.9645 | 0.0355 |
| 14_tuba_low_ledgers/font-leipzig | homr | 0.0208 | 0.011 | 0.0208 | True | True | 16/16 | 0.0729 | 0.0417 |
| 14_tuba_low_ledgers/font-bravura | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.2083 | 0.0417 |
| 14_tuba_low_ledgers/font-gootville | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0208 | 0.0417 |
| 14_tuba_low_ledgers/font-petaluma | audiveris | 0.7396 | 0.7473 | 0.1146 | True | False | 16/15 | 0.7396 | 0.0625 |
| 15_flute_high_ledgers/font-leipzig | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0282 | 0.0 |
| 15_flute_high_ledgers/font-bravura | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.1268 | 0.0 |
| 15_flute_high_ledgers/font-gootville | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0845 | 0.0 |
| 15_flute_high_ledgers/font-petaluma | audiveris | 0.9296 | 0.9844 | 0.1549 | True | False | 16/16 | 0.9296 | 0.0282 |
| 16_key_change/font-leipzig | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0138 | 0.0 |
| 16_key_change/font-bravura | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0828 | 0.0 |
| 16_key_change/font-gootville | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0 | 0.0 |
| 16_key_change/font-petaluma | homr | 0.0138 | 0.0075 | 0.0069 | True | True | 24/24 | 0.7862 | 0.0138 |
| 17_endings/font-leipzig | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0227 | 0.0 |
| 17_endings/font-bravura | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0795 | 0.0 |
| 17_endings/font-gootville | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0227 | 0.0 |
| 17_endings/font-petaluma | homr | 0.0 | 0.0 | 0.0 | True | False | 16/16 | 0.9545 | 0.0 |
| 18_trombone_everything/font-leipzig | homr | 0.0105 | 0.0057 | 0.0105 | True | True | 33/33 | 0.2211 | 0.0105 |
| 18_trombone_everything/font-bravura | homr | 0.0 | 0.0 | 0.0 | True | True | 33/33 | 0.2053 | 0.0 |
| 18_trombone_everything/font-gootville | homr | 0.0105 | 0.0057 | 0.0105 | True | True | 33/33 | 0.1737 | 0.0105 |
| 18_trombone_everything/font-petaluma | homr | 0.0368 | 0.0 | 0.0368 | True | True | 33/36 | 0.8842 | 0.0368 |
| 19_cut_time/font-leipzig | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0081 | 0.0 |
| 19_cut_time/font-bravura | homr | 0.0161 | 0.0084 | 0.0161 | True | True | 24/24 | 0.0565 | 0.0161 |
| 19_cut_time/font-gootville | homr | 0.0161 | 0.0084 | 0.0161 | True | True | 24/24 | 0.0565 | 0.0161 |
| 19_cut_time/font-petaluma | homr | 0.0484 | 0.0252 | 0.0484 | True | True | 24/24 | 0.9758 | 0.0645 |
| 20_ottava/font-leipzig | homr | 0.0139 | 0.0152 | 0.0139 | True | True | 12/11 | 0.0556 | 0.0972 |
| 20_ottava/font-bravura | homr | 0.0139 | 0.0152 | 0.0139 | True | True | 12/11 | 0.0417 | 0.0972 |
| 20_ottava/font-gootville | homr | 0.0972 | 0.1061 | 0.0139 | True | True | 12/11 | 0.0833 | 0.0972 |
| 20_ottava/font-petaluma | audiveris | 0.6389 | 0.6818 | 0.0278 | False | False | 12/11 | 0.6389 | 0.1111 |