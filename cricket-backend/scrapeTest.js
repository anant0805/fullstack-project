const axios = require('axios');
const cheerio = require('cheerio');

const url1 = 'http://www.cricmetric.com/matchup.py?batsman=V+Kohli&bowler=JJ+Bumrah';
axios.get(url1, {
    headers: { 'User-Agent': 'Mozilla/5.0' }
}).then(r => {
    const cookies = r.headers['set-cookie'] ? r.headers['set-cookie'].map(c => c.split(';')[0]).join('; ') : '';
    const $ = cheerio.load(r.data);
    let urls = [];
    $('script').each((i, el) => {
        const text = $(el).html() || "";
        const m = text.match(/var url_string = "([^"]+TWENTY20[^"]+)"/);
        if(m) urls.push("http://www.cricmetric.com" + m[1]);
    });

    if (urls.length > 0) {
        axios.get(urls[0], { 
            headers: { 
                'User-Agent': 'Mozilla/5.0',
                'Referer': url1,
                'Cookie': cookies,
                'X-Requested-With': 'XMLHttpRequest'
            }
        })
        .then(res => console.log(JSON.stringify(res.data, null, 2).substring(0, 500)))
        .catch(console.error);
    }
}).catch(console.error);
