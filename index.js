import { PttCrawler } from '@waynechang65/ptt-crawler';
import { searchOption } from './data.js';
import { FilterOption, TransformToObject, PushMessageAPI, sleep } from './function.js';

// 取得參數
// let args = process.argv.slice(2);
// if (!args[0]) {
// 	console.log('Need LINE_MESSAGE_API_TOKEN !');
// 	process.exit(1); // 終止程式，返回錯誤碼
// }

// if (!args[1]) {
// 	console.log('Need YOU USER ID !');
// 	process.exit(1); // 終止程式，返回錯誤碼
// }

// trim() 去除換行符號
const channelAccessToken = process.env.CHANNEL_ACCESS_TOKEN?.trim();
const userId = process.env.USERID?.trim();

if (!channelAccessToken || !userId) {
    const errorMsg = '錯誤：環境變數 CHANNEL_ACCESS_TOKEN 或 USERID 未設定！';
    console.error(errorMsg);
    process.exit(1);
}

main();

async function main() {
	// *** Initialize ***
	const pttCrawler = new PttCrawler({
		headless: true,
		executablePath: '/usr/bin/chromium',
		args: [
			// --- 這是標準的 Docker 參數 ---
			'--no-sandbox',
			'--disable-setuid-sandbox',
			'--disable-dev-shm-usage',

			// --- 這是針對 Cloud Run / gVisor 的關鍵參數 ---
			'--disable-gpu',       // 關閉 GPU 硬體加速
			'--no-zygote',         // 關閉 Zygote 程序，gVisor 不支援它

			// (如果上面兩行還是失敗，可以再多加這一行試試看)
			// '--single-process'  // 強制 Chromium 在單一程序中執行
		],
	});

	let content = '';
	// split content
	let contentArray = [];
	let failedBoards = 0;

	try {
		await pttCrawler.init({
			concurrency: 1,
		});

		for (let item of searchOption) {
			try {
				const ptt = await pttCrawler.crawl({
					board: item.boardName,
					pages: item.pages,
					skipPBs: true,
				});

				// filter data
				const filteredData = FilterOption(TransformToObject(ptt), item.option);
				// generate log content
				content += filteredData.length > 0 ? `<${item.lineTitle}>\n` : ``;
				for (let post of filteredData) {
					// LINE MESSAGE Length must be between 0 and 5000
					if (content.length < 4500) {
						content += post.approval + ' 推 - ' + '日期:' + post.date + ' - ' + post.title + ' - ' + post.author + ' - ' + post.url + '\n';
					} else {
						contentArray.push(content);
						content = post.approval + ' 推 - ' + '日期:' + post.date + ' - ' + post.title + ' - ' + post.author + ' - ' + post.url + '\n';
					}
				}
			} catch (error) {
				failedBoards++;
				console.error(`Crawl board "${item.boardName}" failed:`, error);
			}
		}
		if (content.length > 0) {
			contentArray.push(content);
		}
	} catch (error) {
		console.error('Crawler error:', error);
		process.exitCode = 1;
		return;
	} finally {
		// *** Close ***
		await pttCrawler.close();
	}

	if (searchOption.length > 0 && failedBoards === searchOption.length) {
		console.error('All boards failed to crawl.');
		process.exitCode = 1;
		return;
	}

	// Line message api
	if (contentArray.length === 0) {
		console.log('no message');
		return;
	}
	if (contentArray.length > 5) {
		console.log('最多一次傳5則訊息');
		return;
	}

	for (let message of contentArray) {
		const ok = await PushMessageAPI(channelAccessToken, userId, message);
		if (!ok) {
			process.exitCode = 1;
		}
		if (contentArray[contentArray.length - 1] === message) return;
		await sleep(0.3);
	}
}
