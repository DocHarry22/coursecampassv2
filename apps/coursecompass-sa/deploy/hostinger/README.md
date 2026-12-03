# CourseCompass Hostinger gateway

Confirmed public address: https://coursecampass.docheng.co.za/
Document root: `public_html/coursecampass/` under the docheng.co.za hosting account.

This folder was a Hostinger placeholder (`default.php`) on 3 December 2026.
The parent Node deployment points to DoCHEngV2 and must not be overwritten.

Deploy only `index.php` and `.htaccess` into this document root. Keep `default.php`
as the recovery copy. All browser paths and queries redirect temporarily (302,
no caching) to the maintained Sites origin. Non-GET/HEAD requests return 405;
this does not proxy credentials, account sessions, APIs or databases.

This is a gateway, not a second independent Hostinger runtime. The application
requires Cloudflare Workers/D1 and Sites-provided identity. Do not deploy its
worker bundle into PHP/Node or trust user-supplied identity headers. A native
Hostinger migration requires a supported storage and authentication adapter.

Rollback: rename `index.php` and `.htaccess` out of the document root; the retained
Hostinger default page can then be selected again. No parent files are changed.
