# WebUntis API

This is a NodeJS Wrapper for the JSON RPC WebUntis API.

The Documentation is available at [https://webuntis.noim.me/](https://webuntis.noim.me/)

In case you need the Untis API Spec (pdf), you need to email Untis directly and ask. I am (legally) not allowed to publish it.

## Note:

As I have not been a student for a long time, I currently have no access to any Untis services. If you want to share your login details with me for testing purposes, contact me via [Telegram](t.me/TheNoim) or other means ([Homepage](noim.io)).

## Examples

### User/Password Login

```javascript
import { WebUntis } from 'webuntis';

const untis = new WebUntis('school', 'username', 'password', 'xyz.webuntis.com');

await untis.login();
const timetable = await untis.getOwnTimetableForToday();

// profit
```

### Installation

This package is compatible with CJS and ESM. *Note:* This package primary target is nodejs. It may also work with runtimes like react-native, but it will probably not work in the browser.

```bash
yarn add webuntis
# Or
npm i webuntis --save
# Or
pnpm i webuntis
```

### Notice

I am not affiliated with Untis GmbH. Use this at your own risk.
