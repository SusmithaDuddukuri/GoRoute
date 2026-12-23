$tests = Get-ChildItem "$PSScriptRoot\goroute30" -Filter *.test.mjs -File
node --experimental-test-coverage --test $tests.FullName
