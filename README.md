Scribe (PDF Annotator) - Backend

Features:
- User signup/login (JWT)
- PDF upload (local filesystem) with UUID
- Persist PDF metadata in MongoDB
- Create/Read/Update/Delete highlights associated with PDF UUID & user
- Download/rename/delete PDFs

Setup:
1. copy .env.sample -> .env and edit values
2. npm install
3. npm run dev
4. Backend base: http://localhost:8000/api/v1

Notes:
- Uploads saved to UPLOAD_DIR.
- Ensure MongoDB is running and MONGODB_URI is correct.
