import { PttCrawler } from '@waynechang65/ptt-crawler';
import { searchOption } from './data.js';
import { FilterOption, TransformToObject, PushMessageAPI, sleep } from './function.js';

// 取得參數
let args = process.argv.slice(2);
if (!args[0]) {
	console.log('Need LINE_MESSAGE_API_TOKEN !');
	process.exit(1); // 終止程式，返回錯誤碼
}

if (!args[1]) {
	console.log('Need YOU USER ID !');
	process.exit(1); // 終止程式，返回錯誤碼
}

main();

async function main() {
	// *** Initialize ***
	const pttCrawler = new PttCrawler({
		headless: true,
		args: ['--disable-setuid-sandbox', '--no-sandbox'],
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
		await PushMessageAPI(args[0], args[1], message);
		if (contentArray[contentArray.length - 1] === message) return;
		await sleep(0.3);
	}
}
