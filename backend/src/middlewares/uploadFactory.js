import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

export const createUploader = (folderName, fieldRules = {}) => {
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(process.cwd(), 'uploads', folderName);
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      // Keep original filename but add timestamp to avoid conflicts
      const timestamp = Date.now();
      const ext = path.extname(file.originalname);
      const nameWithoutExt = path.basename(file.originalname, ext);
      const filename = `${nameWithoutExt}_${timestamp}${ext}`;

      // Store a clean path for DB
      if (!req.savedFiles) req.savedFiles = {};
      
      // Handle multiple files for the same field (like gallery)
      if (req.savedFiles[file.fieldname]) {
        if (Array.isArray(req.savedFiles[file.fieldname])) {
          req.savedFiles[file.fieldname].push(`/uploads/${folderName}/${filename}`);
        } else {
          req.savedFiles[file.fieldname] = [req.savedFiles[file.fieldname], `/uploads/${folderName}/${filename}`];
        }
      } else {
        req.savedFiles[file.fieldname] = `/uploads/${folderName}/${filename}`;
      }

      cb(null, filename);
    }
  });

  const fileFilter = (req, file, cb) => {
    const rules = fieldRules[file.fieldname];
    if (!rules) {
      console.log(`No rules defined for field: ${file.fieldname}`);
      return cb(new Error('No rules defined for this field'));
    }

    if (!rules.allowedTypes.includes(file.mimetype)) {
      console.log(`Invalid file type for ${file.fieldname}: ${file.mimetype}`);
      return cb(new Error(`Invalid file type for ${file.fieldname}`));
    }

    console.log(`File validation passed for ${file.fieldname}: ${file.mimetype}`);
    cb(null, true);
  };

  const uploader = multer({
    storage,
    fileFilter,
    limits: {
      fileSize: Math.max(
        ...Object.values(fieldRules).map(rule => rule.maxSize || 20 * 1024 * 1024)
      )
    }
  });

  return uploader;
};
