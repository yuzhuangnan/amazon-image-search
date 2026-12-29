# Privacy Policy

Initially effective: August 1, 2026. Last revised: December 29, 2026.
Source baseline: V3.5.0. [简体中文](PRIVACY.md)

This policy applies to “Find Similar Images for Amazon” (Chinese name: 图片找同款 for Amazon).

## 1. Purpose

The extension processes images only to fulfill an image search initiated by the user.
It sends the selected image URL or pixels to Amazon StyleSnap to find similar products.
It has no developer-operated image server, advertising, data sales, profiling, credit assessment,
or unrelated data-use purpose.

## 2. Information processed

- The image URL selected by the user, and page content/element positions needed to locate it.
- Visible pixels of a selected image or a manually selected area of the active tab.
- A file chosen or dropped into the popup, an image pasted there, or an image read on an explicit clipboard search.
- Temporary source type, task state, random task identifier and creation time needed for handoff and cleanup.
- Preferred and recent Amazon marketplace domains, and browser language/region used to infer a target marketplace. Marketplace preferences may remain locally and are not a complete browsing-history record.

The extension does not seek to collect or retain browsing history, passwords, authentication
cookies, payment information, contacts, precise location, or personal profiles. Images can
incidentally contain private content; select only content you intend to send to Amazon.

## 3. Processing

Only an Amazon image CDN URL can be sent as an online image-search query. Embedded URL
usernames or passwords are rejected. Other selected images use locally captured visible pixels;
if automatic location fails, the extension starts manual area selection instead of sending the
third-party image URL to Amazon.

By default, choosing, dropping or pasting an image starts a search immediately. Preview & crop keeps the image in popup memory until confirmation. Only the confirmed crop or full image enters the search flow. Cancel sends nothing. Other files are not scanned. Clipboard access is user-initiated. Originals larger than 25 MB are rejected.
If the browser returns multiple clipboard image items, none are sent to Amazon. Multiple formats within a single item count as one image.
Supported images are converted locally to JPEG and resized to a maximum longest edge of
2500 pixels when needed. Images still above the processing limit are rejected.

## 4. Transmission and third parties

The selected Amazon CDN URL or image pixels are transmitted directly from the browser to
Amazon StyleSnap. They do not pass through a developer-operated server or image host.
Amazon controls its own processing, retention, availability and account requirements under
its terms and [privacy notice](https://www.amazon.com/privacy). The extension does not control
Amazon's results or subsequent use. The developer does not share these images with other
parties for advertising or marketing, or sell or rent them.

## 5. Local storage and retention

Images and temporary task data may be stored in extension-local storage during handoff.
After the extension confirms results for a local task, it deletes the corresponding record.
If confirmation is missed, a record may remain until cleanup even when Amazon has shown results.
Interrupted records are scheduled for cleanup about 30 minutes after creation. Browser closure,
sleep or delayed scheduling can postpone cleanup until the extension runs again.
Temporary records are not synchronized to a developer server.

Preferred and recent marketplace domains are retained separately as settings, not deleted
with each search. The extension does not maintain a separate diagnostic history; this does
not mean it stores no temporary task state or preferences. Users can change their preferred
marketplace or use automatic selection. Uninstalling removes the extension's local data.

## 6. Permissions

- `contextMenus`: display the three image-search actions.
- `activeTab`: access the current tab after an explicit user action.
- `scripting`: locate the selected image or present image/area-selection controls.
- `clipboardRead`: read an image after the user selects clipboard search.
- `storage`: temporarily retain images/tasks and retain marketplace preferences.
- `unlimitedStorage`: support larger images or short bursts of tasks without a small default storage quota.
- `alarms`: schedule cleanup of expired temporary records.
- Supported Amazon host permissions: perform image handoff and observe results/errors on the chosen marketplace.

All extension logic is packaged locally. The extension does not download or execute remote JavaScript.

## 7. User controls

The extension does not automatically scan or upload images in the background. A popup action, context-menu action or configured shortcut is required. The extension recognizes 23 Amazon sites and offers eight destinations. Unsupported sites require a manual choice. Cancel the choice to send nothing. A one-time choice does not change your default. Users may decline clipboard access, use another
entry point, change marketplace preferences or shortcuts, dismiss the current status notice,
disable the extension, or uninstall it. Dismissing a notice does not undo an image already sent.

## 8. Security

Processing is limited to the selected content and necessary task information. Images are sent
using HTTPS Amazon pages. No guarantee is made that internet transmission or a third-party
service is absolutely secure. Avoid selecting unrelated sensitive information.

## 9. Children

The extension is not directed at children and does not intentionally collect children's personal
information. Contact the developer if you believe information has been processed inappropriately.

## 10. Changes

Material changes to functionality, permissions or data handling will be reflected in this policy
and the applicable store disclosures before the corresponding release.

## 11. Contact

Contact the developer through [GitHub Issues](https://github.com/yuzhuangnan/amazon-image-search/issues).
Do not post private images, credentials or personal information in public issues.

This is not an official Amazon product and is not sponsored or endorsed by Amazon.
Amazon and StyleSnap are names or marks of their respective owners.
