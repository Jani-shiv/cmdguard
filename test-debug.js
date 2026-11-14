// Test 2: macos-chmod-recursive-system - check the full pattern
const re2 = /chmod\s+(?:-[A-Za-z]*[R])\s+(?:\/System|\/System\/Library|\/Library|\/Applications|\/private|\/usr|\/bin|\/sbin|\/etc|\/var)/i;
const test2 = 'chmod -R 777 /System';
console.log('Test 2 (chmod -R 777 /System):', re2.test(test2));

// The issue: pattern expects /System immediately after flags, but there's "777 " in between
// Need to allow optional arguments between flags and path
const re2fixed = /chmod\s+(?:-[A-Za-z]*[R])\s+(?:[^\s]+\s+)*(?:\/System|\/System\/Library|\/Library|\/Applications|\/private|\/usr|\/bin|\/sbin|\/etc|\/var)/i;
console.log('Test 2 fixed:', re2fixed.test('chmod -R 777 /System'));

// Test 3: launchctl - check the full pattern
const re3 = /launchctl\s+(?:unload|remove)\b[^\n]*\b(?:com\.apple\.|system\/|\/System\/Library\/LaunchDaemons\/|\/Library\/LaunchDaemons\/|\/Library\/LaunchAgents\/)/i;
const test3 = 'launchctl unload /Library/LaunchDaemons/com.bad.daemon.plist';
console.log('\nTest 3 (launchctl unload):', re3.test(test3));

// Check what the pattern matches
const re3a = /launchctl\s+(?:unload|remove)\b[^\n]*/i;
console.log('Part 1:', re3a.exec('launchctl unload /Library/LaunchDaemons/com.bad.daemon.plist'));

// The issue: \b(?:com\.apple\.|system\/|\/System\/Library\/LaunchDaemons\/|\/Library\/LaunchDaemons\/|\/Library\/LaunchAgents\/)
// This requires a word boundary before the path, but /Library/... starts with / which is not a word char
// The \b before the group requires the previous char to be a word char, but the previous char is space
// Actually \b matches between space (non-word) and / (non-word) - so \b should match
// Let me check
const test3b = '/Library/LaunchDaemons/com.bad.daemon.plist';
console.log('\nWord boundary test:', /\b/.test(test3b), /\b/.exec(test3b));

// The issue: the pattern has \b before the group, but the previous char is space (non-word) and / is non-word
// So \b doesn't match between two non-word chars
// Need to remove the \b or use a different approach

// Test 4: macos-sudoers-edit
const re4 = /(?:echo|cat|printf)\s+[^|]*\|\s*sudo\s+tee\s+\/etc\/sudoers|sudo\s+(?:vi|vim|nano|sed)\s+(?:-i\s*''\s+)?\/etc\/sudoers/i;
const test4 = "sudo sed -i '' 's/^%admin/%admin/' /etc/sudoers";
console.log('\nTest 4 (sudo sed):', re4.test(test4));

// The issue: pattern expects /etc/sudoers immediately after optional -i '' part
// But test has: sed -i '' 's/^%admin/%admin/' /etc/sudoers
// There's 's/^%admin/%admin/' between -i '' and /etc/sudoers
// Need to allow arbitrary arguments between sed flags and the file path

const re4fixed = /sudo\s+(?:vi|vim|nano|sed)\s+(?:-i\s*''\s+)?(?:[^\s]+\s+)*\/etc\/sudoers/i;
console.log('\nTest 4 fixed:', re4fixed.test("sudo sed -i '' 's/^%admin/%admin/' /etc/sudoers"));