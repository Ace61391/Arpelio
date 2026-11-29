# QA cycle0

SER = symbol error rate (edit distance / truth length; lower is better).

| input | n | final full SER | pitch SER | rhythm SER | audiveris | homr | picked best |
|---|---|---|---|---|---|---|---|
| pdf | 10 | 0.0 | 0.0 | 0.0 | 0.036 | 0.0 | 10/10 |
| photo | 10 | 0.0 | 0.0 | 0.0 | 0.071 | 0.0 | 10/10 |
| png | 10 | 0.0 | 0.0 | 0.0 | 0.033 | 0.0 | 10/10 |
| scan | 10 | 0.0 | 0.0 | 0.0 | 0.041 | 0.0 | 10/10 |
| ALL | 40 | 0.0 | 0.0 | 0.0 | 0.045 | 0.0 | 40/40 |

| case | chosen | full SER | pitch | rhythm | key | time | measures t/p | audiveris SER | homr SER |
|---|---|---|---|---|---|---|---|---|---|
| 01_c_major_quarters/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 8/8 | 0.1667 | 0.0 |
| 01_c_major_quarters/png | homr | 0.0 | 0.0 | 0.0 | True | True | 8/8 | 0.1667 | 0.0 |
| 01_c_major_quarters/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 8/8 | 0.1667 | 0.0 |
| 01_c_major_quarters/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 8/8 | 0.3333 | 0.0 |
| 02_g_major_eighths/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0192 | 0.0 |
| 02_g_major_eighths/png | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0192 | 0.0 |
| 02_g_major_eighths/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0192 | 0.0 |
| 02_g_major_eighths/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0192 | 0.0 |
| 03_f_major_waltz/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0545 | 0.0 |
| 03_f_major_waltz/png | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0545 | 0.0 |
| 03_f_major_waltz/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0727 | 0.0 |
| 03_f_major_waltz/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0545 | 0.0 |
| 04_bb_major_bass/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0204 | 0.0 |
| 04_bb_major_bass/png | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0204 | 0.0 |
| 04_bb_major_bass/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0204 | 0.0 |
| 04_bb_major_bass/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 12/12 | 0.0204 | 0.0 |
| 05_d_major_dotted/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0111 | 0.0 |
| 05_d_major_dotted/png | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0444 | 0.0 |
| 05_d_major_dotted/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0444 | 0.0 |
| 05_d_major_dotted/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0556 | 0.0 |
| 06_eb_major_bass_rests/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0132 | 0.0 |
| 06_eb_major_bass_rests/png | audiveris | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 06_eb_major_bass_rests/scan | audiveris | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 06_eb_major_bass_rests/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0132 | 0.0 |
| 07_a_minor_accidentals/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0488 | 0.0 |
| 07_a_minor_accidentals/png | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0122 | 0.0 |
| 07_a_minor_accidentals/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0488 | 0.0 |
| 07_a_minor_accidentals/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.1098 | 0.0 |
| 08_long_two_page/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 0.0118 | 0.0 |
| 08_long_two_page/png | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 0.0079 | 0.0 |
| 08_long_two_page/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 0.0118 | 0.0 |
| 08_long_two_page/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 48/48 | 0.0787 | 0.0 |
| 09_six_eight/pdf | audiveris | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 09_six_eight/png | audiveris | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 09_six_eight/scan | audiveris | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 09_six_eight/photo | audiveris | 0.0 | 0.0 | 0.0 | True | True | 16/16 | 0.0 | 0.0 |
| 10_ab_major_bass_long/pdf | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0182 | 0.0 |
| 10_ab_major_bass_long/png | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0061 | 0.0 |
| 10_ab_major_bass_long/scan | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0303 | 0.0 |
| 10_ab_major_bass_long/photo | homr | 0.0 | 0.0 | 0.0 | True | True | 32/32 | 0.0242 | 0.0 |