---
"ekklesia-frontend": patch
---

Keep a voter logged in after a page reload or a direct load. The app now asks the backend whether there is a session, and no longer stores the session token in a script cookie or sends it in an `Authorization` header.
