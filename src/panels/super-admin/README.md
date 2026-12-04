# AURVED Super Admin demo

Run `npm run build:check` and `npm run preview`. With the default base URL, open `/aurved-admin/super-admin/` in the same browser and origin as `/aurved-admin/`.

1. Use the Institution Panel sign-up form to submit an owner application with sample contact details and files. Save the request reference.
2. Open the Super Admin demo, select the application and review each document. Verify the application, request corrections, or reject it with a reason.
3. If corrections are requested, use **Track a request** with the reference and email. Send a reply and any replacement sample files, then review the submission again in Super Admin.
4. Verify the application, confirm the location, choose the feature plan, and activate the workspace. The owner can open it from **Track a request**.
5. Find the workspace under **Institutions** to change its assigned features or decide a feature plan request. Check the application history for review and plan decisions.

Both demos use browser storage. Sample files are stored in IndexedDB. Workspaces, permissions and plan changes are browser-local, and handover uses the demo request reference and email. Use sample data. The GitHub Pages deployment publishes both demo entry points on the same origin. A production Super Admin domain and cross-domain data require a backend.

The remaining demo sections cover the full frontend console roadmap. **Institutions** manages workspace lifecycle, package assignment, requested plans, billing cycles and learner limits. **Packages** stores reusable templates. **Features** controls live, beta, hidden and retired releases. **Academics** accepts draft references and reviewed curriculum versions. **Usage** shows aggregate demo counts. Institutions open **Support** requests from their Help centre. **Audit** lists console decisions and exports them to CSV.
