# DAYBREAK · Interactive Drug Prevention Simulation System

DAYBREAK is a standalone web application featuring two interactive criminal investigations, investigation notebooks and evidence boards, drug prevention training, discussion forums, private messaging, news and educational resources, a radio player, and a memorial dedicated to fallen officers.

All identities and case scenarios are intended solely for educational simulation. Please use fictional aliases and do not upload real identity documents, personal information, or actual criminal case records.

## 1. Running the Application on Windows

1. Install [Node.js 24](https://nodejs.org/) and extract the entire ZIP package into a directory with write permissions.
2. Double-click `start-windows.cmd`, or open the folder containing `package.json` in Visual Studio Code and execute the following command in the terminal:

   ```sh
   node server.mjs
   ```

   The standalone package includes a prebuilt `build/` directory, allowing the application to run without installing dependencies on the first launch.

3. Open [http://127.0.0.1:3000/](http://127.0.0.1:3000/) in a web browser. Keep the terminal window open while using the application. Press `Ctrl+C` to stop the server.

   Please access the application through this address. Opening `index.html` directly or using Live Server alone will not enable the authentication API.

4. Select **Register New User** when accessing the application for the first time.

   - Username: 3–24 English letters, numbers, or underscores.
   - Password: 8–128 characters.
   - Alias: Maximum 14 characters.

   Guest mode allows users to preview memorial tributes without publishing them.

   The standalone version uses its own independent database. It is separate from the original private website, and no existing user information has been exported.

## 2. Demonstrating Multi-User Functionality

- Register Account A in a normal browser window and Account B in a private or incognito window. Both users must connect to the same server address. Avoid launching two independent server instances on different computers, as they would use separate databases.

- Obtain each user's public identification number from the personnel profile and add the other user as a colleague through the Frontline Intelligence interface. Once the request is accepted, both users can exchange private messages.

- Access permissions for investigation notebooks and evidence boards can be granted independently for each case.

- Private messages and forum posts support a single attachment of up to 1 MiB in JPG, PNG, WebP, PDF, or UTF-8 TXT format.

- Account A can publish a forum post, while Account B can reply to it and save it. Saved posts can be accessed through **Investigation Notebook → Colleagues' Insights**. Account A can edit or delete its own content.

- Select the white flower to enter the **Memorial** and offer a white chrysanthemum. After the first offering, the clouds disperse, and the offering status is saved in the user's profile. Subsequent offerings replay the falling-petal animation. Each memorial stone represents an unnamed hero.

- The **Leave a Tribute** function provides three predefined messages and an option to write a custom single-line message of up to 48 characters. The illuminated text gradually appears from left to right, remains visible briefly, and then fades out.

- Account B can open or refresh the tribute book to read the message. Account A can edit or delete its own tributes. Memorial tributes are visible to authenticated users and are not private messages.

- **Frontline Intelligence → News Resources → Educational Videos** contains eight video clips. Select a clip and start playback manually. The radio audio temporarily pauses during video playback.

- Loading sequences and platform recommendation content were removed from the clips associated with pages 14 and 29 of the source materials. Three additional audio-only extracts are not included in the video library.

- Some videos contain intense flashing effects or injury-related imagery. Please read the content notices before playback.

## 3. Timed Challenges and Error Review Book

Open the drug prevention bookshelf in the office and select the assessment mode in Volume III.

Each assessment randomly selects 20 multiple-choice questions from a question bank of 70 questions. No duplicate questions appear within the same assessment.

The following assessment and review mechanisms are implemented:

- Scores are calculated according to the number of correct answers.
- Incorrect and unanswered questions are automatically added to the Error Review Book.
- Repeated incorrect answers increase the error count while preserving existing personal annotations.
- Users can manually save questions to the Error Review Book during an assessment.
- Answer explanations become available after submission.
- Returning to the bookshelf and reopening the same assessment restores the questions, answers, and deadline within the same browser tab.

Cross-device assessment recovery is not supported and should not be relied upon.

The Error Review Book, accessible from the bottom-right corner of the interface, supports:

- Searching saved questions.
- Manually adding questions from the complete question bank.
- Creating and modifying personal annotations.
- Removing saved questions.
- Retrying incorrectly answered questions.

Once a question is answered correctly during a retry, its review entry and associated personal annotation are removed. This operation does not modify the original question in the question bank.

For authenticated users, the Error Review Book is saved as part of the user's persistent profile. Progress made in guest mode is cleared when the guest session ends.

The question bank is located in:

```text
app/question-bank.ts
```

Question identifiers are used to associate questions with existing saved records. When adding new questions, append them after the corresponding data version and update the relevant validation logic and tests accordingly.

The Officer's Learning Guide contains nine chapters and 35 sections, including two additional chapters:

- The Current State of Drug Prevention in China.
- The Principles of Addiction.

Further reading resources are provided at the end of relevant sections.

## 4. Development, Build and Testing

Execute the following commands in the project root directory.

An internet connection is required when installing dependencies for the first time.

```sh
npm ci
npm run check
npm run build
npm test
npm start
```

After modifying TypeScript, TSX, or CSS files, rebuild the application and restart the server. If a prebuilt `build/` directory is distributed, ensure that it is updated to match the latest source code.

### 4.1 Technology Stack

| Component | Technology |
|---|---|
| Front-end framework | React |
| Programming languages | TypeScript, JavaScript |
| Interface styling | CSS |
| Build tool | esbuild |
| Back-end runtime | Node.js 24 |
| Database | SQLite |
| Client–server communication | HTTP and JSON |
| Deployment platform | Render |

### 4.2 Source Code Structure

| File or directory | Responsibility |
|---|---|
| `client.tsx` | Main React client entry point |
| `app/` | React and TypeScript pages, styles, case scenarios, training data, and audiovisual interaction logic |
| `app/memorial.tsx` | Memorial interface and interaction logic |
| `app/memorial.css` | Memorial interface styling |
| `app/exchange.tsx` | Frontline intelligence and multimedia interface |
| `app/clips.json` | Educational video metadata |
| `public/films/` | Educational video resources |
| `app/question-bank.ts` | Assessment question bank |
| `app/network.ts` | Client-side API communication |
| `lib/hq.ts` | Authentication, sessions, permissions, forums, colleague relationships, tributes, and user records |
| `server.mjs` | HTTP server, application API, static resources, and media byte-range requests |
| `storage.mjs` | SQLite storage, database migrations, and attachment management |
| `drizzle/*.sql` | Database schema migrations |
| `tests/smoke.test.mjs` | Automated application and integration tests |
| `hosted-reference/` | Reference implementation and database snapshots from the original hosted application |
| `licenses/` | Third-party software licence notices |
| `public/*-LICENSE.txt` | Font and resource licence notices |
| `build/client.js.LEGAL.txt` | Licence notices associated with the generated client bundle |

### 4.3 Client–Server Communication

The client communicates with the same-origin API through `app/network.ts`, using:

```http
POST /api/save
```

The application service in `lib/hq.ts` handles:

- User registration and authentication.
- Session management.
- Access control and authorisation.
- Forum operations.
- Colleague relationships and private messaging.
- Memorial tributes.
- User profile and progress management.

The HTTP server in `server.mjs` serves the website, processes API requests, and supports partial content delivery for audio and video resources.

The storage module in `storage.mjs` manages the SQLite database, database schema upgrades, and attachment storage.

### 4.4 Database Setup and Initial Data

Whenever the application starts, it applies all previously unapplied SQL migrations in:

```text
drizzle/*.sql
```

These files define and update the database schema. They must be retained when distributing the source code.

The standalone application uses an independent database. Users can register fictional test accounts to demonstrate its functionality without accessing the original hosted application's records.

Automated tests create their own temporary test accounts and records in an isolated test database.

### 4.5 Automated Testing

The automated test suite is located in:

```text
tests/smoke.test.mjs
```

The tests start the application service in a temporary directory and register two test accounts.

The test suite covers:

- Unauthorised access and permission enforcement.
- Updating and deleting user-generated records.
- Sending and retrieving private messages.
- Saving forum content.
- Attachment management.
- Reopening the database within the application process.
- HTTP byte-range requests for all eight educational videos.

Temporary test data is removed after testing. The automated tests do not modify the user's existing database.

### 4.6 Hosted Reference Implementation

The `hosted-reference/` directory retains the original private website's application code, cloud-side routes, database definitions, and migration snapshots for reference and comparison.

Both versions share the public media resources and SQL migration files.

This directory is not included in the standalone application's build process and does not require separate deployment. No cloud platform credentials or private infrastructure configurations are included.

### 4.7 Third-Party Licences and Assets

Third-party dependency and font licence information is retained in:

```text
licenses/
public/*-LICENSE.txt
build/client.js.LEGAL.txt
```

Public distribution rights for background music, narrative content, videos, and images must be reviewed separately before wider publication.

## 5. Deploying a Multi-User Website from GitHub

GitHub can be used to store and manage the project source code. However, GitHub Pages only supports static website hosting, whereas DAYBREAK also requires a Node.js server and persistent data storage.

The following instructions describe a single-instance deployment suitable for classroom demonstrations.

The GitHub repository may remain private while users access the application through its public deployment URL.

### 5.1 Recommended Method: Render Blueprint

1. Extract the project and execute `npm test` locally.

2. Use GitHub Desktop to publish the project as a **private repository**.

   The repository root should directly contain the following files and directories:

   ```text
   render.yaml
   package.json
   app/
   public/
   ```

   Do not upload only the ZIP archive, and do not commit real user records.

3. Open the [Render Dashboard](https://dashboard.render.com/) and select **New → Blueprint**.

4. Connect the GitHub repository, select the appropriate branch, and load the `render.yaml` configuration from the project root.

5. When selecting a service region, prioritise the geographical location of the intended users.

   The provided configuration includes:

   - A paid Web Service with 0.5 CPU and 512 MB RAM.
   - A 1 GB persistent disk.

   These resources incur hosting charges. Review the estimated cost, disk configuration, service name, and other settings before creating the deployment.

   Do not create an additional duplicate Web Service.

6. The application uses Node.js 24. During the build process, Render installs dependencies, performs type checking, builds the application, and runs the automated tests.

7. After deployment, open the HTTPS address generated by Render.

   The following health-check endpoint should return `ok`:

   ```text
   /healthz
   ```

8. Website visitors must register a DAYBREAK account but do not need a GitHub account.

   Keeping the source repository private does not prevent external access to the deployed website. The independently deployed website does not inherit accounts from the original application.

9. Automatic deployment following ordinary code pushes is disabled in the provided configuration.

   To update the deployed application, manually deploy the latest commit through the service dashboard.

   When modifying the Blueprint configuration itself, review the platform's synchronisation notices and any associated changes in hosting costs.

10. Before publicly sharing the application, complete the stability, data persistence, and safety checks described in Section 5.2.

**Related documentation:**

- [Render Blueprint Setup](https://render.com/docs/infrastructure-as-code)
- [Render Blueprint Specification](https://render.com/docs/blueprint-spec)

### 5.2 Alternative Deployment Method and Production Checks

1. Create a GitHub repository and upload the extracted project files.

   Ensure that `package.json` and `Dockerfile` are located in the repository root.

   Do not commit runtime data, environment variable files, or private credentials. Using a Git client to commit the complete project directory and reviewing `.gitignore` is recommended.

2. Create a Web Service on a hosting platform that supports Node.js and persistent storage, and connect the GitHub repository.

   For example, when deploying on Render, select the Node.js runtime and configure the following environment variables:

   | Environment variable | Value | Purpose |
   |---|---|---|
   | `NODE_VERSION` | `24` | Specifies the Node.js runtime version |
   | `HOST` | `0.0.0.0` | Allows external network access |
   | `DATA_DIR` | `/var/data` | Specifies the persistent data directory |
   | `PORT` | Platform-provided value | Specifies the HTTP listening port |

   Build command:

   ```sh
   npm ci --include=dev && npm run build
   ```

   Start command:

   ```sh
   node server.mjs
   ```

   Health-check path:

   ```text
   /healthz
   ```

3. **Before the first deployment**, attach a writable persistent disk to the same service instance at:

   ```text
   /var/data
   ```

   Render persistent disks require a paid service.

   Without persistent storage, redeploying or replacing the service instance may result in the loss of user accounts, saved progress, attachments, and memorial tributes.

   When using Docker, the default data directory is:

   ```text
   /data
   ```

   Ensure that the mounted data volume is writable by the container's `node` user.

4. Register two temporary test accounts using the deployed HTTPS address and repeat the multi-user demonstration described in Section 2.

   Restart the service, sign in again, and verify that saved records remain available.

   Only one application instance should be maintained for the current deployment architecture.

   When creating a backup, stop the service and copy the entire `DATA_DIR`, including the SQLite database files and the `attachments` directory.

   Do not store private data inside the `public/` directory.

5. Before making the website available to unfamiliar users, complete the following operational and safety checks:

   - Review third-party asset distribution rights.
   - Provide appropriate privacy notices.
   - Establish content moderation and reporting procedures.
   - Verify backup and recovery procedures.
   - Configure upload quotas.
   - Implement appropriate abuse-prevention measures.

   The current version is intended for classroom demonstrations and small-scale testing.

   Login requests are subject to rate limiting. Requests forwarded through a shared proxy may use the same rate limit. Rehearsal is recommended before multiple users attempt to access the application simultaneously from a university computer laboratory.

   Horizontal scaling would require migration to a shared database and object storage.

**Related documentation:**

- [About GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
- [Render Web Services](https://render.com/docs/web-services)
- [Render Persistent Disks](https://render.com/docs/disks)

### 5.3 Project Deployment URL

The DAYBREAK project is deployed at:

https://daybreak-hq.onrender.com

The public deployment provides access to the application through a standard web browser. Local demonstration remains recommended for assessment purposes to avoid reliance on external network conditions.

## 6. CRUD Functionality for Classroom Demonstration

DAYBREAK implements multiple complete Create, Read, Update, and Delete (CRUD) workflows suitable for classroom assessment.

| Data entity | Create | Read | Update | Delete |
|---|---|---|---|---|
| Error Review Book | Manually add questions or automatically save incorrect answers after submission | Search questions and view answer explanations | Edit personal annotations and update error counts | Manually remove questions or remove them automatically after a correct retry |
| Memorial Tributes | `leaveTribute` | `tributes`, including pagination and filtering personal entries | `editTribute` | `removeTribute` |
| Forum Posts | `publish`, `reply` | `forum`, `topic` | `edit` | Delete personal posts or replies |
| Investigation Notes | Create personal investigation notes | View notes within case records | Edit existing notes | Delete personally created notes |

Memorial tributes and forum posts are validated by the server according to the author's identity.

Investigation notes are saved as part of the user's personal profile. Revision numbers are used to prevent outdated browser windows from overwriting newer saved progress.

During a classroom demonstration, a second account can retrieve the same memorial tribute or forum post to demonstrate shared data access and author-specific modification permissions.

## 7. Known Limitations

The current version is designed primarily for educational demonstrations and small-scale multi-user testing.

Known limitations and considerations include:

- Cross-device assessment recovery is not supported.
- The application currently uses a single-server deployment architecture.
- Persistent data requires a properly configured writable storage directory.
- Frequent simultaneous requests may be affected by rate limiting.
- Audio and video playback performance may vary depending on browser compatibility, device performance, and network conditions.
- Wider public distribution requires further review of third-party asset permissions, privacy protection, content moderation, backup recovery, and abuse-prevention mechanisms.

## 8. Educational Use and Disclaimer

DAYBREAK is an interactive drug prevention education platform developed as an academic project for COMP3421 — Web Application Design and Development.

The application combines immersive fictional investigations, drug prevention learning, interactive assessments, personal progress management, and multi-user communication.

All investigation scenarios and simulated identities are intended for educational purposes. The application is not an official law enforcement system and must not be used to process real criminal investigations, confidential documents, or personal information.

Please use fictional identities and dummy data when testing or demonstrating the system.
