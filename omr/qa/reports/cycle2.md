# QA cycle2

SER = symbol error rate (edit distance / truth length; lower is better).

| input | n | final full SER | pitch SER | rhythm SER | audiveris | homr | picked best |
|---|---|---|---|---|---|---|---|
| exif | 20 | 0.006 | 0.006 | 0.001 | 0.087 | 0.006 | 19/20 |
| harsh | 20 | 0.006 | 0.006 | 0.001 | 1.0 | 0.006 | 20/20 |
| pdf | 20 | 0.008 | 0.007 | 0.002 | 0.03 | 0.008 | 18/20 |
| photo | 20 | 0.006 | 0.006 | 0.001 | 0.091 | 0.006 | 19/20 |
| png | 20 | 0.008 | 0.007 | 0.002 | 0.026 | 0.008 | 18/20 |
| scan | 20 | 0.006 | 0.006 | 0.002 | 0.094 | 0.006 | 19/20 |
| scanpdf | 20 | 0.005 | 0.005 | 0.0 | 0.533 | 0.005 | 20/20 |
| ALL | 140 | 0.006 | 0.006 | 0.001 | 0.266 | 0.006 | 133/140 |

| case | chosen | full SER | pitch | rhythm | key | time | measures t/p | audiveris SER | homr SER |
|---|---|---|---|---|---|---|---|---|---|
| 01_c_major_quarters/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 8/8 | 0.1667 | 0.0 |
| 01_c_major_quarters/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 8/8 | 1.0 | 0.0 |
| 01_c_major_quarters/png | homr | 0.0 | 0.0 | 0.0 | True | True | 8/8 | 0.1667 | 0.0 |
| 01_c_major_quarters/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 8/8 | 0.1667 | 0.0 |
| 01_c_major_quarters/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 8/8 | 0.3333 | 0.0 |
| 01_c_major_quarters/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 8/7 | 1.0 | 0.0 |
| 01_c_major_quarters/exif | homr | 0.0 | 0.0 | 0.0 | True | True | 8/8 | 0.25 | 0.0 |
| 02_g_major_eighths/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0192 | 0.0 |
| 02_g_major_eighths/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0192 | 0.0 |
| 02_g_major_eighths/png | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0192 | 0.0 |
| 02_g_major_eighths/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0192 | 0.0 |
| 02_g_major_eighths/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0192 | 0.0 |
| 02_g_major_eighths/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 1.0 | 0.0 |
| 02_g_major_eighths/exif | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0192 | 0.0 |
| 03_f_major_waltz/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0545 | 0.0 |
| 03_f_major_waltz/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.5273 | 0.0 |
| 03_f_major_waltz/png | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0545 | 0.0 |
| 03_f_major_waltz/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0727 | 0.0 |
| 03_f_major_waltz/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0545 | 0.0 |
| 03_f_major_waltz/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 1.0 | 0.0 |
| 03_f_major_waltz/exif | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0545 | 0.0 |
| 04_bb_major_bass/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0204 | 0.0 |
| 04_bb_major_bass/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 1.0 | 0.0 |
| 04_bb_major_bass/png | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0204 | 0.0 |
| 04_bb_major_bass/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0204 | 0.0 |
| 04_bb_major_bass/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0204 | 0.0 |
| 04_bb_major_bass/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 12/11 | 1.0 | 0.0 |
| 04_bb_major_bass/exif | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0204 | 0.0 |
| 05_d_major_dotted/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0111 | 0.0 |
| 05_d_major_dotted/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0667 | 0.0 |
| 05_d_major_dotted/png | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0444 | 0.0 |
| 05_d_major_dotted/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0444 | 0.0 |
| 05_d_major_dotted/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0556 | 0.0 |
| 05_d_major_dotted/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 1.0 | 0.0 |
| 05_d_major_dotted/exif | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0667 | 0.0 |
| 06_eb_major_bass_rests/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0132 | 0.0 |
| 06_eb_major_bass_rests/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 1.0 | 0.0 |
| 06_eb_major_bass_rests/png | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 06_eb_major_bass_rests/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 06_eb_major_bass_rests/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0132 | 0.0 |
| 06_eb_major_bass_rests/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 1.0 | 0.0 |
| 06_eb_major_bass_rests/exif | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0526 | 0.0 |
| 07_a_minor_accidentals/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0488 | 0.0 |
| 07_a_minor_accidentals/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0854 | 0.0 |
| 07_a_minor_accidentals/png | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0122 | 0.0 |
| 07_a_minor_accidentals/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0488 | 0.0 |
| 07_a_minor_accidentals/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.1098 | 0.0 |
| 07_a_minor_accidentals/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 1.0 | 0.0 |
| 07_a_minor_accidentals/exif | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0854 | 0.0 |
| 08_long_two_page/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 0.0118 | 0.0 |
| 08_long_two_page/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 0.5866 | 0.0 |
| 08_long_two_page/png | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 0.0079 | 0.0 |
| 08_long_two_page/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 0.0118 | 0.0 |
| 08_long_two_page/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 0.0787 | 0.0 |
| 08_long_two_page/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 1.0 | 0.0 |
| 08_long_two_page/exif | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 0.0787 | 0.0 |
| 09_six_eight/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 09_six_eight/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.661 | 0.0 |
| 09_six_eight/png | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 09_six_eight/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 09_six_eight/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 09_six_eight/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 1.0 | 0.0 |
| 09_six_eight/exif | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 10_ab_major_bass_long/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0182 | 0.0 |
| 10_ab_major_bass_long/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 1.0 | 0.0 |
| 10_ab_major_bass_long/png | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0061 | 0.0 |
| 10_ab_major_bass_long/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0303 | 0.0 |
| 10_ab_major_bass_long/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0242 | 0.0 |
| 10_ab_major_bass_long/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 1.0 | 0.0 |
| 10_ab_major_bass_long/exif | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0242 | 0.0 |
| 11_band_march_ties/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 25/25 | 0.0 | 0.0 |
| 11_band_march_ties/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 25/25 | 0.0125 | 0.0 |
| 11_band_march_ties/png | homr | 0.0 | 0.0 | 0.0 | True | True | 25/25 | 0.0 | 0.0 |
| 11_band_march_ties/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 25/25 | 0.0 | 0.0 |
| 11_band_march_ties/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 25/25 | 0.0 | 0.0 |
| 11_band_march_ties/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 25/25 | 1.0 | 0.0 |
| 11_band_march_ties/exif | homr | 0.0 | 0.0 | 0.0 | True | True | 25/25 | 0.0125 | 0.0 |
| 12_triplets_slurs/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0091 | 0.0 |
| 12_triplets_slurs/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0636 | 0.0 |
| 12_triplets_slurs/png | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0091 | 0.0 |
| 12_triplets_slurs/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0909 | 0.0 |
| 12_triplets_slurs/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.1091 | 0.0 |
| 12_triplets_slurs/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 1.0 | 0.0 |
| 12_triplets_slurs/exif | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.1091 | 0.0 |
| 13_band_part_mmrest/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0414 | 0.0 |
| 13_band_part_mmrest/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.6036 | 0.0 |
| 13_band_part_mmrest/png | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0237 | 0.0 |
| 13_band_part_mmrest/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0414 | 0.0 |
| 13_band_part_mmrest/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.3609 | 0.0 |
| 13_band_part_mmrest/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 1.0 | 0.0 |
| 13_band_part_mmrest/exif | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.2899 | 0.0 |
| 14_tuba_low_ledgers/pdf | homr | 0.0417 | 0.022 | 0.0417 | True | True | 16/16 | 0.0104 | 0.0417 |
| 14_tuba_low_ledgers/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0208 | 0.0 |
| 14_tuba_low_ledgers/png | homr | 0.0417 | 0.022 | 0.0417 | True | True | 16/16 | 0.0104 | 0.0417 |
| 14_tuba_low_ledgers/scan | homr | 0.0208 | 0.011 | 0.0208 | True | True | 16/16 | 0.0104 | 0.0208 |
| 14_tuba_low_ledgers/photo | homr | 0.0208 | 0.011 | 0.0208 | True | True | 16/16 | 0.0104 | 0.0208 |
| 14_tuba_low_ledgers/harsh | homr | 0.0208 | 0.011 | 0.0208 | True | True | 16/16 | 1.0 | 0.0208 |
| 14_tuba_low_ledgers/exif | homr | 0.0208 | 0.011 | 0.0208 | True | True | 16/16 | 0.0104 | 0.0208 |
| 15_flute_high_ledgers/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0141 | 0.0 |
| 15_flute_high_ledgers/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0282 | 0.0 |
| 15_flute_high_ledgers/png | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 15_flute_high_ledgers/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0986 | 0.0 |
| 15_flute_high_ledgers/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0845 | 0.0 |
| 15_flute_high_ledgers/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 1.0 | 0.0 |
| 15_flute_high_ledgers/exif | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0986 | 0.0 |
| 16_key_change/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0069 | 0.0 |
| 16_key_change/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0483 | 0.0 |
| 16_key_change/png | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0069 | 0.0 |
| 16_key_change/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0966 | 0.0 |
| 16_key_change/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.1241 | 0.0 |
| 16_key_change/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 1.0 | 0.0 |
| 16_key_change/exif | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.1241 | 0.0 |
| 17_endings/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0114 | 0.0 |
| 17_endings/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 1.0 | 0.0 |
| 17_endings/png | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0227 | 0.0 |
| 17_endings/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0341 | 0.0 |
| 17_endings/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.1023 | 0.0 |
| 17_endings/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 1.0 | 0.0 |
| 17_endings/exif | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.1023 | 0.0 |
| 18_trombone_everything/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 33/33 | 0.0421 | 0.0 |
| 18_trombone_everything/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 33/33 | 1.0 | 0.0 |
| 18_trombone_everything/png | homr | 0.0 | 0.0 | 0.0 | True | True | 33/33 | 0.0105 | 0.0 |
| 18_trombone_everything/scan | homr | 0.0105 | 0.0 | 0.0105 | True | True | 33/33 | 0.9684 | 0.0105 |
| 18_trombone_everything/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 33/33 | 0.1895 | 0.0 |
| 18_trombone_everything/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 33/33 | 1.0 | 0.0 |
| 18_trombone_everything/exif | homr | 0.0 | 0.0 | 0.0 | True | True | 33/33 | 0.1895 | 0.0 |
| 19_cut_time/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0081 | 0.0 |
| 19_cut_time/scanpdf | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 1.0 | 0.0 |
| 19_cut_time/png | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0081 | 0.0 |
| 19_cut_time/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0081 | 0.0 |
| 19_cut_time/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0242 | 0.0 |
| 19_cut_time/harsh | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 1.0 | 0.0 |
| 19_cut_time/exif | homr | 0.0 | 0.0 | 0.0 | True | True | 24/24 | 0.0323 | 0.0 |
| 20_ottava/pdf | homr | 0.1111 | 0.1212 | 0.0 | True | True | 12/12 | 0.0972 | 0.1111 |
| 20_ottava/scanpdf | homr | 0.0972 | 0.1061 | 0.0 | True | True | 12/12 | 0.9306 | 0.0972 |
| 20_ottava/png | homr | 0.1111 | 0.1212 | 0.0 | True | True | 12/12 | 0.0972 | 0.1111 |
| 20_ottava/scan | homr | 0.0972 | 0.1061 | 0.0 | True | True | 12/12 | 0.1111 | 0.0972 |
| 20_ottava/photo | homr | 0.0972 | 0.1061 | 0.0 | True | True | 12/12 | 0.0972 | 0.0972 |
| 20_ottava/harsh | homr | 0.0972 | 0.1061 | 0.0 | True | True | 12/12 | 1.0 | 0.0972 |
| 20_ottava/exif | homr | 0.0972 | 0.1061 | 0.0 | True | True | 12/12 | 0.1111 | 0.0972 |