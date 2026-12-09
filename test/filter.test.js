import { test, expect } from '@jest/globals';
import { FilterOption, TransformToObject } from '../function.js';

let data = [
	{
		approval: 3,
		title: "[其它] 小富士刀盤裝不回去",
		date: "2024/5/12",
		author: "smallta",
		mark: "",
		url: "https://www.ptt.cc/bbs/Coffee/M.1715514993.A.EE9.html",
		content: null,
	},
	{
		approval: 3,
		title: "[器材] Flair Pro2升級58～",
		date: "2024/5/12",
		author: "BelugaJ",
		mark: "",
		url: "https://www.ptt.cc/bbs/Coffee/M.1715511962.A.D85.html",
		content: null,
	},
	{
		approval: 3,
		title: "Re: [器材] 分享便宜入手niche的方式",
		date: "2024/5/12",
		author: "BelugaJ",
		mark: "",
		url: "https://www.ptt.cc/bbs/Coffee/M.1715497984.A.1B4.html",
		content: null,
	},
	{
		approval: 38,
		title: "[廣宣]五間厝咖啡 母親節與大家分享愛",
		date: "2024/5/12",
		author: "wesiy",
		mark: "",
		url: "https://www.ptt.cc/bbs/Coffee/M.1715497321.A.92C.html",
		content: null,
	},
	{
		approval: 9999,
		title: "[情報] 送！精品咖啡分享包！直接送!有夠送！",
		date: "2024/5/12",
		author: "allpafighter",
		mark: "",
		url: "https://www.ptt.cc/bbs/Coffee/M.1715482137.A.BFC.html",
		content: null,
	},
	{
		approval: 8,
		title: "[其它] 求推咖啡有關的podcast",
		date: "2024/5/13",
		author: "benevolent96",
		mark: "",
		url: "https://www.ptt.cc/bbs/Coffee/M.1715458440.A.75C.html",
		content: null,
	},
];

test("{}", () => {
	expect({ a: 1 }).toStrictEqual({ a: 1 });
});

test("{}", () => {
	expect({ a: 1 }).toEqual({ a: 1 });
});

test("filter no options", () => {
	expect(FilterOption(data, {})).toStrictEqual(data);
});

test("filter by approval", () => {
	expect(
		FilterOption(data, {
			approval: 20,
		})
	).toStrictEqual(data.filter((x) => x.approval >= 20));
});

test("filter by authors", () => {
	expect(
		FilterOption(data, {
			authors: ["smallta"],
		})
	).toStrictEqual(data.filter((x) => x.author === "smallta"));
});

test("filter by two authors", () => {
	expect(
		FilterOption(data, {
			authors: ["smallta", "BelugaJ"],
		})
	).toStrictEqual(
		data.filter((x) => x.author === "smallta" || x.author === "BelugaJ")
	);
});

test("filter by title", () => {
	expect(
		FilterOption(data, {
			title_Includes: "小富士",
		})
	).toStrictEqual(data.filter((x) => x.title.includes("小富士")));
});

test("filter by title array (must include all keywords)", () => {
	const mdData = [
		{ approval: 10, title: "[M.D.] 新限制", date: "2024/5/12", author: "a", mark: "", url: "" },
		{ approval: 10, title: "[M.D.] 11/24新限制卡表", date: "2024/5/12", author: "b", mark: "", url: "" },
		{ approval: 10, title: "[M.D.] 牌組分享", date: "2024/5/12", author: "c", mark: "", url: "" },
		{ approval: 10, title: "[情報] 新限制卡表", date: "2024/5/12", author: "d", mark: "", url: "" },
	];

	expect(
		FilterOption(mdData, {
			title_Includes: ["[M.D.]", "新限制"],
		})
	).toStrictEqual([mdData[0], mdData[1]]);
});

test("filter by multiple options", () => {
	expect(
		FilterOption(data, {
			title_Includes: "小富士",
			approval: 20,
		})
	).toStrictEqual([]);
});

test("filter by daysPriorToday", () => {
	expect(
		FilterOption(data, {
			daysPriorToday: 3,
		})
	).toStrictEqual([]);
});

test("filter by approval and daysPriorToday", () => {
	expect(
		FilterOption(data, {
			approval: 20,
			daysPriorToday: 3,
		})
	).toStrictEqual([]);
});

test("TransformToObject maps MergedPages from ptt-crawler v3", () => {
	const referenceDate = new Date("2026-06-01T12:00:00+08:00");
	const mockPtt = {
		titles: ["[情報] 測試文章", "[討論] 空白推文", "[心得] 數字推文"],
		urls: [
			"https://www.ptt.cc/bbs/Coffee/M.1.A.html",
			"https://www.ptt.cc/bbs/Coffee/M.2.A.html",
			"https://www.ptt.cc/bbs/Coffee/M.3.A.html",
		],
		rates: ["爆", "", "50"],
		authors: ["user1", "user2", "user3"],
		dates: ["5/12", "5/13", "5/14"],
		marks: ["M", "", "S"],
	};

	expect(TransformToObject(mockPtt, referenceDate)).toStrictEqual([
		{
			approval: 9999,
			title: "[情報] 測試文章",
			date: "2026/5/12",
			author: "user1",
			mark: "M",
			url: "https://www.ptt.cc/bbs/Coffee/M.1.A.html",
		},
		{
			approval: 0,
			title: "[討論] 空白推文",
			date: "2026/5/13",
			author: "user2",
			mark: "",
			url: "https://www.ptt.cc/bbs/Coffee/M.2.A.html",
		},
		{
			approval: 50,
			title: "[心得] 數字推文",
			date: "2026/5/14",
			author: "user3",
			mark: "S",
			url: "https://www.ptt.cc/bbs/Coffee/M.3.A.html",
		},
	]);
});

test("TransformToObject assigns current year for December and November posts in December", () => {
	const referenceDate = new Date("2026-12-09T18:00:00+08:00");
	const mockPtt = {
		titles: ["Dec post", "Nov post", "Last year Dec post"],
		urls: ["u1", "u2", "u3"],
		rates: ["10", "20", "30"],
		authors: ["a", "b", "c"],
		dates: ["12/09", "11/28", "12/20"],
		marks: ["", "", ""],
	};

	const result = TransformToObject(mockPtt, referenceDate);
	expect(result.map((x) => x.date)).toStrictEqual([
		"2026/12/09",
		"2026/11/28",
		"2025/12/20",
	]);
	// Should not mutate input dates array
	expect(mockPtt.dates).toStrictEqual(["12/09", "11/28", "12/20"]);
});

test("TransformToObject handles cross-year January and December posts", () => {
	const referenceDate = new Date("2027-01-02T10:00:00+08:00");
	const mockPtt = {
		titles: ["Jan post", "Dec post"],
		urls: ["u1", "u2"],
		rates: ["10", "20"],
		authors: ["a", "b"],
		dates: ["1/02", "12/30"],
		marks: ["", ""],
	};

	const result = TransformToObject(mockPtt, referenceDate);
	expect(result.map((x) => x.date)).toStrictEqual(["2027/1/02", "2026/12/30"]);
});

test("FilterOption daysPriorToday includes posts exactly N calendar days ago regardless of time", () => {
	const referenceDate = new Date("2026-12-09T18:30:00+08:00");
	const posts = [
		{ approval: 30, title: "today", date: "2026/12/09", author: "a", mark: "", url: "" },
		{ approval: 30, title: "5 days ago", date: "2026/12/04", author: "b", mark: "", url: "" },
		{ approval: 30, title: "6 days ago", date: "2026/12/03", author: "c", mark: "", url: "" },
	];

	const filtered = FilterOption(posts, { approval: 20, daysPriorToday: 5 }, referenceDate);
	expect(filtered.map((x) => x.title)).toStrictEqual(["today", "5 days ago"]);
});

test("TransformToObject handles empty MergedPages", () => {
	const emptyPtt = {
		titles: [],
		urls: [],
		rates: [],
		authors: [],
		dates: [],
		marks: [],
	};

	expect(TransformToObject(emptyPtt)).toStrictEqual([]);
});