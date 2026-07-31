const mysql = require('mysql2/promise');

async function runAssignment() {
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: '', // Replace with your MySQL password
    });

    await connection.query(`CREATE DATABASE IF NOT EXISTS retail_store;`);
    await connection.query(`USE retail_store;`);

    // 1- Create the required tables for the retail store database based on the tables structure and relationships.
    await connection.query(`
        CREATE TABLE IF NOT EXISTS Suppliers (
            SupplierID INT PRIMARY KEY AUTO_INCREMENT,
            SupplierName TEXT,
            ContactNumber TEXT
        );
    `);

    await connection.query(`
        CREATE TABLE IF NOT EXISTS Products (
            ProductID INT PRIMARY KEY AUTO_INCREMENT,
            ProductName TEXT,
            Price DECIMAL(10, 2),
            StockQuantity INT,
            SupplierID INT,
            FOREIGN KEY (SupplierID) REFERENCES Suppliers(SupplierID) ON DELETE CASCADE
        );
    `);

    await connection.query(`
        CREATE TABLE IF NOT EXISTS Sales (
            SaleID INT PRIMARY KEY AUTO_INCREMENT,
            ProductID INT,
            QuantitySold INT,
            SaleDate DATE,
            FOREIGN KEY (ProductID) REFERENCES Products(ProductID) ON DELETE CASCADE
        );
    `);

    // 2- Add a column "Category" to the Products table.
    await connection.query(`ALTER TABLE Products ADD COLUMN Category VARCHAR(255);`);

    // 3- Remove the "Category" column from Products.
    await connection.query(`ALTER TABLE Products DROP COLUMN Category;`);

    // 4- Change "ContactNumber" column in Suppliers to VARCHAR (15).
    await connection.query(`ALTER TABLE Suppliers MODIFY COLUMN ContactNumber VARCHAR(15);`);

    // 5- Add a NOT NULL constraint to ProductName.
    await connection.query(`ALTER TABLE Products MODIFY COLUMN ProductName VARCHAR(255) NOT NULL;`);

    // 6- Perform Basic Inserts:
    // a. Add a supplier with the name 'FreshFoods' and contact number '01001234567'.
    const [supplierRes] = await connection.query(
        `INSERT INTO Suppliers (SupplierName, ContactNumber) VALUES ('FreshFoods', '01001234567');`
    );
    const supplierId = supplierRes.insertId;

    // b. Insert three products ('Milk', 'Bread', 'Eggs') provided by 'FreshFoods'.
    await connection.query(`
        INSERT INTO Products (ProductName, Price, StockQuantity, SupplierID) VALUES 
        ('Milk', 15.00, 50, ${supplierId}),
        ('Bread', 10.00, 30, ${supplierId}),
        ('Eggs', 20.00, 40, ${supplierId});
    `);

    // c. Add a record for the sale of 2 units of 'Milk' made on '2025-05-20'.
    const [milkResult] = await connection.query(`SELECT ProductID FROM Products WHERE ProductName = 'Milk' LIMIT 1;`);
    const milkId = milkResult[0].ProductID;

    await connection.query(`
        INSERT INTO Sales (ProductID, QuantitySold, SaleDate) 
        VALUES (${milkId}, 2, '2025-05-20');
    `);

    // 7- Update the price of 'Bread' to 25.00.
    await connection.query(`UPDATE Products SET Price = 25.00 WHERE ProductName = 'Bread';`);

    // 8- Delete the product 'Eggs'.
    await connection.query(`DELETE FROM Products WHERE ProductName = 'Eggs';`);

    // 9- Retrieve the total quantity sold for each product.
    const [q9] = await connection.query(`
        SELECT p.ProductID, p.ProductName, COALESCE(SUM(s.QuantitySold), 0) AS TotalQuantitySold
        FROM Products p
        LEFT JOIN Sales s ON p.ProductID = s.ProductID
        GROUP BY p.ProductID, p.ProductName;
    `);
    console.log("Q9 - Total Quantity Sold:", q9);

    // 10- Get the product with the highest stock.
    const [q10] = await connection.query(`
        SELECT * FROM Products ORDER BY StockQuantity DESC LIMIT 1;
    `);
    console.log("Q10 - Highest Stock Product:", q10);

    // 11- Find suppliers with names starting with 'F'.
    const [q11] = await connection.query(`
        SELECT * FROM Suppliers WHERE SupplierName LIKE 'F%';
    `);
    console.log("Q11 - Suppliers starting with F:", q11);

    // 12- Show all products that have never been sold.
    const [q12] = await connection.query(`
        SELECT p.* 
        FROM Products p
        LEFT JOIN Sales s ON p.ProductID = s.ProductID
        WHERE s.SaleID IS NULL;
    `);
    console.log("Q12 - Never Sold Products:", q12);

    // 13- Get all sales along with product name and sale date.
    const [q13] = await connection.query(`
        SELECT s.SaleID, p.ProductName, s.SaleDate, s.QuantitySold
        FROM Sales s
        JOIN Products p ON s.ProductID = p.ProductID;
    `);
    console.log("Q13 - Sales Details:", q13);

    // 14- Create a user "store_manager" and give them SELECT, INSERT, and UPDATE permissions on all tables.
    await connection.query(`CREATE USER IF NOT EXISTS 'store_manager'@'localhost' IDENTIFIED BY 'password123';`);
    await connection.query(`GRANT SELECT, INSERT, UPDATE ON retail_store.* TO 'store_manager'@'localhost';`);

    // 15- Revoke UPDATE permission from "store_manager".
    await connection.query(`REVOKE UPDATE ON retail_store.* FROM 'store_manager'@'localhost';`);

    // 16- Grant DELETE permission to "store_manager" only on the Sales table.
    await connection.query(`GRANT DELETE ON retail_store.Sales TO 'store_manager'@'localhost';`);

    await connection.end();
}

runAssignment().catch(console.error);