# 上学、科举、入仕、官场（js/exam.js）

- 功名在 `p.f.gong`：1 县试 2 童生 3 秀才 4 举人 5 贡士 6 进士。`f.jia` 甲次，`f.zhuang` 状元，`f.hanlin` 翰林，`f.lin` 廪生，`f.jian` 监生，`f.wuju / wujin` 武举人、武进士。
- `TRACKS.exam`：1 读书人 2 秀才 3 举人（均无品），4 知县（正七品）… 9 内阁首辅（正一品）。前三阶只能靠考试升。
- `TRACKS.clerk`：书办、典吏、典史、主簿、县丞；县丞可求保举做知县。
- `TRACKS.army`：军士、小旗、总旗、百户、千户、指挥使、总兵，共 7 阶。
- 出身 `f.path`：juan 捐纳（止于知州）、li 吏员（止于知州）、jian 举荐（止于知府）、yin 恩荫（止于侍郎）；进士非翰林不入内阁。
- 考期：县试二月、府试四月（每年），院试六月（三年两次），乡试八月（年份 % 3 == 0），会试次年三月，殿试四月。新帝登基次年开恩科。
- 升迁：三年考满得「卓异」（`f.zhuo`，只管一次）；翰林免。贪墨记 `f.tan`，满 3 会被弹劾。罢官记 `f.ex`，可谋起复；致仕记 `f.retire`。
- 界面可用 `Life.Exam.nextExam(S, p, 武科?)` → `{ id, n, at, when, cost, off } | null`，`Life.Exam.GONG[Life.Exam.gong(p)]` 为功名名称。
