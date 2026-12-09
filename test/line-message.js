import { PushMessageAPI } from '../function.js';
import token from '../line-message-api-token.json' with { type: 'json' };
/** 其他可選方案 */
// const token = JSON.parse(fs.readFileSync('./line-message-api-token.json', 'utf8'));
import userID from '../userID.json' with { type: 'json' };

(async () => {
    await PushMessageAPI(token.token, userID.userID, 'Hello test!');
})();

