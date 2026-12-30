---
"ekklesia-frontend": patch
---

A vote submission that fails no longer looks cast or pending. The ballot and proposal pages say the last submission did not go through, the affected proposals are marked as not recorded, and the choices are kept as unsubmitted drafts that can be submitted again. After a failed submission, the vote dialog checks what happened to the package: it shows the receipt if the vote landed, and otherwise offers a retry that can succeed, asking for a new signature when the package failed.
