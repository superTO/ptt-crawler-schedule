import fetch from 'node-fetch';

function getTaipeiDateParts(date) {
	const taipei = new Date(date.getTime() + 8 * 60 * 60 * 1000);
	return {
		year: taipei.getUTCFullYear(),
		month: taipei.getUTCMonth() + 1,
		day: taipei.getUTCDate(),
	};
}

function resolvePttDate(dateStr, today) {
	const trimmed = dateStr.trim();
	const [monthStr, dayStr] = trimmed.split('/');
	const month = parseInt(monthStr, 10);
	const day = parseInt(dayStr, 10);

	if (Number.isNaN(month) || Number.isNaN(day)) {
		return `${today.year}/${trimmed}`;
	}

	const isFuture =
		month > today.month ||
		(month === today.month && day > today.day);

	const year = isFuture ? today.year - 1 : today.year;
	return `${year}/${trimmed}`;
}

function parseYmdDate(dateStr) {
	const [year, month, day] = dateStr.trim().split('/').map(Number);
	return new Date(year, month - 1, day);
}

/**
 * @param {*} ptt: PTTResponse
 * @param {Date} [referenceDate]
 * @returns PTTResult[]
 */
export function TransformToObject(ptt, referenceDate = new Date()) {
	const result = [];
	const today = getTaipeiDateParts(referenceDate);

	for (let i = 0; i < ptt.titles.length; i++) {
		result.push({
			approval: ptt.rates[i] === '爆' ? 9999 : ptt.rates[i] === '' ? 0 : parseInt(ptt.rates[i]),
			title: ptt.titles[i],
			date: resolvePttDate(ptt.dates[i], today),
			author: ptt.authors[i],
			mark: ptt.marks[i],
			url: ptt.urls[i],
		});
	}

	return result;
}

/**
 * @param {PTTResult[]} ptt
 * @param {object} options
 * @param {Date} [referenceDate]
 * @return PTTResult[]
 */
export function FilterOption(ptt, options, referenceDate = new Date()) {
	const cutoffDate = options.daysPriorToday != null
		? (() => {
			const today = getTaipeiDateParts(referenceDate);
			return new Date(today.year, today.month - 1, today.day - options.daysPriorToday);
		})()
		: null;

	return ptt
		// 推文數
		// 若沒設定 approval default = 0
		.filter(x => x.approval >= (options.approval || 0))
		// 日期
		.filter(x => cutoffDate ? parseYmdDate(x.date) >= cutoffDate : true)
		// 作者
		.filter(x => options.authors ? options.authors.includes(x.author) : true)
		// 標題
		.filter(x => {
			if (!options.title_Includes) return true;
			const keywords = Array.isArray(options.title_Includes)
				? options.title_Includes
				: [options.title_Includes];
			return keywords.every(keyword => x.title.includes(keyword));
		})
}

/**
 * @param {string} token Channel access token
 * @param {string} userID Your user ID
 * @param {string} message (message.length <= 5000)
 */
export async function PushMessageAPI(token, userID, message) {
	const LINE_MESSAGING_API = 'https://api.line.me/v2/bot/message/push';
	const LINE_HEADER = {
		'Content-Type': 'application/json',
		'Authorization': `Bearer ${token}`
	};

	try {
		const response = await fetch(LINE_MESSAGING_API, {
			method: 'POST',
			headers: LINE_HEADER,
			body: JSON.stringify({
				"to": userID,
				"messages": [
					{
						"type": "text",
						"text": message
					}
				]
			})
		});

		if (!response.ok) {
			const errorBody = await response.text();
			console.error(`LINE Messaging API error (${response.status}):`, errorBody);
			return false;
		}
		return true;
	} catch (error) {
		console.error('Error:', error);
		return false;
	}
}

/**
 * @param {number} sec
 */
export const sleep = async (sec) => new Promise(resolve => setTimeout(resolve, sec * 1000));


// FilterOption(testData, {})

// interface PTTResponse {
//   titles: string[];
//   urls: string[];
//   rates: string[];
//   authors: string[];
//   dates: string[];
//   marks: string[];
// }

// interface PTTResult {
//   approval: number;
//   title: string;
//   date: string;
//   author: string;
//   mark: string;
//   url: string;
// }