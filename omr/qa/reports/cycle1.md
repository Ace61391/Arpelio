# QA cycle1

SER = symbol error rate (edit distance / truth length; lower is better).

| input | n | final full SER | pitch SER | rhythm SER | audiveris | homr | picked best |
|---|---|---|---|---|---|---|---|
| harsh | 20 | 0.007 | 0.006 | 0.003 | 1.0 | 0.007 | 20/20 |
| pdf | 20 | 0.01 | 0.007 | 0.004 | 0.03 | 0.008 | 17/20 |
| photo | 20 | 0.006 | 0.006 | 0.002 | 0.09 | 0.006 | 19/20 |
| png | 20 | 0.008 | 0.007 | 0.003 | 0.025 | 0.008 | 18/20 |
| scan | 20 | 0.007 | 0.006 | 0.002 | 0.094 | 0.007 | 19/20 |
| ALL | 100 | 0.008 | 0.006 | 0.003 | 0.248 | 0.007 | 93/100 |

| case | chosen | full SER | pitch | rhythm | key | time | measures t/p | audiveris SER | homr SER |
|---|---|---|---|---|---|---|---|---|---|
| 01_c_major_quarters/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 8/8 | 0.1667 | 0.0 |
| 01_c_major_quarters/png | homr | 0.0 | 0.0 | 0.0 | True | True | 8/8 | 0.1667 | 0.0 |
| 01_c_major_quarters/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 8/8 | 0.1667 | 0.0 |
| 01_c_major_quarters/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 8/8 | 0.3333 | 0.0 |
| 01_c_major_quarters/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 8/7 | 1.0 | 0.0 |
| 02_g_major_eighths/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0192 | 0.0 |
| 02_g_major_eighths/png | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0192 | 0.0 |
| 02_g_major_eighths/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0192 | 0.0 |
| 02_g_major_eighths/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0192 | 0.0 |
| 02_g_major_eighths/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 1.0 | 0.0 |
| 03_f_major_waltz/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0545 | 0.0 |
| 03_f_major_waltz/png | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0545 | 0.0 |
| 03_f_major_waltz/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0727 | 0.0 |
| 03_f_major_waltz/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0545 | 0.0 |
| 03_f_major_waltz/harsh | homr | 0.0182 | 0.0 | 0.0182 | True | True | 16/17 | 1.0 | 0.0182 |
| 04_bb_major_bass/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0204 | 0.0 |
| 04_bb_major_bass/png | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0204 | 0.0 |
| 04_bb_major_bass/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0204 | 0.0 |
| 04_bb_major_bass/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0204 | 0.0 |
| 04_bb_major_bass/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 12/11 | 1.0 | 0.0 |
| 05_d_major_dotted/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0111 | 0.0 |
| 05_d_major_dotted/png | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0444 | 0.0 |
| 05_d_major_dotted/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0444 | 0.0 |
| 05_d_major_dotted/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0556 | 0.0 |
| 05_d_major_dotted/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 1.0 | 0.0 |
| 06_eb_major_bass_rests/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0132 | 0.0 |
| 06_eb_major_bass_rests/png | audiveris | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 06_eb_major_bass_rests/scan | audiveris | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 06_eb_major_bass_rests/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0132 | 0.0 |
| 06_eb_major_bass_rests/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 1.0 | 0.0 |
| 07_a_minor_accidentals/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0488 | 0.0 |
| 07_a_minor_accidentals/png | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0122 | 0.0 |
| 07_a_minor_accidentals/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0488 | 0.0 |
| 07_a_minor_accidentals/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.1098 | 0.0 |
| 07_a_minor_accidentals/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 1.0 | 0.0 |
| 08_long_two_page/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 0.0118 | 0.0 |
| 08_long_two_page/png | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 0.0079 | 0.0 |
| 08_long_two_page/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 0.0118 | 0.0 |
| 08_long_two_page/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 0.0787 | 0.0 |
| 08_long_two_page/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 1.0 | 0.0 |
| 09_six_eight/pdf | audiveris | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 09_six_eight/png | audiveris | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 09_six_eight/scan | audiveris | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 09_six_eight/photo | audiveris | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 09_six_eight/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 1.0 | 0.0 |
| 10_ab_major_bass_long/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0182 | 0.0 |
| 10_ab_major_bass_long/png | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0061 | 0.0 |
| 10_ab_major_bass_long/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0303 | 0.0 |
| 10_ab_major_bass_long/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0242 | 0.0 |
| 10_ab_major_bass_long/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 1.0 | 0.0 |
| 11_band_march_ties/pdf | audiveris | 0.0 | 0.0 | 0.0 | True | True | 25/25 | 0.0 | 0.0 |
| 11_band_march_ties/png | audiveris | 0.0 | 0.0 | 0.0 | True | True | 25/25 | 0.0 | 0.0 |
| 11_band_march_ties/scan | audiveris | 0.0 | 0.0 | 0.0 | True | True | 25/25 | 0.0 | 0.0 |
| 11_band_march_ties/photo | audiveris | 0.0 | 0.0 | 0.0 | True | True | 25/25 | 0.0 | 0.0 |
| 11_band_march_ties/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 25/25 | 1.0 | 0.0 |
| 12_triplets_slurs/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0091 | 0.0 |
| 12_triplets_slurs/png | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0091 | 0.0 |
| 12_triplets_slurs/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0909 | 0.0 |
| 12_triplets_slurs/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.1091 | 0.0 |
| 12_triplets_slurs/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 1.0 | 0.0 |
| 13_band_part_mmrest/pdf | audiveris | 0.0355 | 0.0 | 0.0355 | True | True | 32/27 | 0.0355 | 0.0 |
| 13_band_part_mmrest/png | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0237 | 0.0 |
| 13_band_part_mmrest/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0414 | 0.0 |
| 13_band_part_mmrest/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.355 | 0.0 |
| 13_band_part_mmrest/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 1.0 | 0.0 |
| 14_tuba_low_ledgers/pdf | homr | 0.0417 | 0.022 | 0.0417 | True | True | 16/16 | 0.0104 | 0.0417 |
| 14_tuba_low_ledgers/png | homr | 0.0417 | 0.022 | 0.0417 | True | True | 16/16 | 0.0104 | 0.0417 |
| 14_tuba_low_ledgers/scan | homr | 0.0208 | 0.011 | 0.0208 | True | True | 16/16 | 0.0104 | 0.0208 |
| 14_tuba_low_ledgers/photo | homr | 0.0208 | 0.011 | 0.0208 | True | True | 16/16 | 0.0104 | 0.0208 |
| 14_tuba_low_ledgers/harsh | homr | 0.0208 | 0.011 | 0.0208 | True | True | 16/16 | 1.0 | 0.0208 |
| 15_flute_high_ledgers/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0141 | 0.0 |
| 15_flute_high_ledgers/png | audiveris | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 15_flute_high_ledgers/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0986 | 0.0 |
| 15_flute_high_ledgers/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0845 | 0.0 |
| 15_flute_high_ledgers/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 1.0 | 0.0 |
| 16_key_change/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0069 | 0.0 |
| 16_key_change/png | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0069 | 0.0 |
| 16_key_change/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0966 | 0.0 |
| 16_key_change/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.1241 | 0.0 |
| 16_key_change/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 1.0 | 0.0 |
| 17_endings/pdf | homr | 0.0114 | 0.0 | 0.0114 | True | True | 16/17 | 0.0114 | 0.0114 |
| 17_endings/png | homr | 0.0114 | 0.0 | 0.0114 | True | True | 16/17 | 0.0227 | 0.0114 |
| 17_endings/scan | homr | 0.0114 | 0.0 | 0.0114 | True | True | 16/17 | 0.0341 | 0.0114 |
| 17_endings/photo | homr | 0.0114 | 0.0 | 0.0114 | True | True | 16/17 | 0.1023 | 0.0114 |
| 17_endings/harsh | homr | 0.0114 | 0.0 | 0.0114 | True | True | 16/17 | 1.0 | 0.0114 |
| 18_trombone_everything/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 33/33 | 0.0368 | 0.0 |
| 18_trombone_everything/png | homr | 0.0 | 0.0 | 0.0 | True | True | 33/33 | 0.0105 | 0.0 |
| 18_trombone_everything/scan | homr | 0.0105 | 0.0 | 0.0105 | True | True | 33/33 | 0.9684 | 0.0105 |
| 18_trombone_everything/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 33/33 | 0.1842 | 0.0 |
| 18_trombone_everything/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 33/33 | 1.0 | 0.0 |
| 19_cut_time/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0081 | 0.0 |
| 19_cut_time/png | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0081 | 0.0 |
| 19_cut_time/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0081 | 0.0 |
| 19_cut_time/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0242 | 0.0 |
| 19_cut_time/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 1.0 | 0.0 |
| 20_ottava/pdf | homr | 0.1111 | 0.1212 | 0.0 | True | True | 12/12 | 0.0972 | 0.1111 |
| 20_ottava/png | homr | 0.1111 | 0.1212 | 0.0 | True | True | 12/12 | 0.0694 | 0.1111 |
| 20_ottava/scan | homr | 0.0972 | 0.1061 | 0.0 | True | True | 12/12 | 0.1111 | 0.0972 |
| 20_ottava/photo | homr | 0.0972 | 0.1061 | 0.0 | True | True | 12/12 | 0.0972 | 0.0972 |
| 20_ottava/harsh | homr | 0.0972 | 0.1061 | 0.0 | True | True | 12/12 | 1.0 | 0.0972 |