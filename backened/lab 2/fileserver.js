import fs from "node:fs/promises";

const filePath = "data.txt";

// Create file
async function createFile(content) {
    try {
        await fs.writeFile(filePath, content);
        console.log("File Created successfully");
    } catch (error) {
        console.log("Error Creating File:", error);
    }
}

// Read file
async function readFile() {
    try {
        const data = await fs.readFile(filePath, "utf-8");
        console.log(data);
    } catch (error) {
        console.log("Error Reading File:", error);
    }
}

// Update file
async function updateFile(content) {
    try {
        await fs.writeFile(filePath, content);
        console.log("File updated successfully");
    } catch (error) {
        console.log("Error updating file:", error);
    }
}

// Delete file
async function deleteFile() {
    try {
        await fs.unlink(filePath);
        console.log("File deleted successfully");
    } catch (error) {
        console.log("Error deleting file:", error);
    }
}

// Calling functions
await createFile("Hello World 121   .Welcome to the backend Programming");

await readFile();

 await updateFile("Hello JavaScript");

 await readFile();

 //await deleteFile();