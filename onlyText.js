import { PttCrawler } from '@waynechang65/ptt-crawler';
import { searchOption } from './data.js';
import { FilterOption, TransformToObject } from './function.js';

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

	if (contentArray.length === 0) {
		console.log('no message');
		return;
	}

	for (let message of contentArray) {
		console.log(message);
		if (contentArray[contentArray.length - 1] === message) return;
	}
}
