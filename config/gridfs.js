import mongoose from "mongoose";
import { GridFSBucket } from "mongodb";

let bucket;

export const initializeGridFS = () => {
    if (!mongoose.connection.db) {
        throw new Error("MongoDB connection is not ready");
    }

    bucket = new GridFSBucket(
        mongoose.connection.db,
        {
            bucketName: "agreementFiles"
        }
    );

    console.log("GridFS Initialized Successfully");

    return bucket;
};

export const getGridFSBucket = () => {
    if (!bucket) {
        throw new Error("GridFS is not initialized");
    }

    return bucket;
};