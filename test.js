const { chromium } = require('playwright');
const path = require('path');

(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();
    
    const errors = [];
    const warnings = [];
    
    // Capture console messages
    page.on('console', msg => {
        if (msg.type() === 'error') {
            errors.push(msg.text());
        } else if (msg.type() === 'warning') {
            warnings.push(msg.text());
        }
    });
    
    // Capture page errors
    page.on('pageerror', err => {
        errors.push(err.message);
    });
    
    try {
        // Load the page
        const filePath = path.join(__dirname, 'index.html');
        await page.goto(`file://${filePath}`, { waitUntil: 'networkidle' });
        
        // Wait for the app to initialize
        await page.waitForTimeout(1000);
        
        console.log('=== Restaurant System Test Results ===');
        console.log(`Login screen visible: ${await page.$('#login-screen') !== null}`);
        
        // Test login functionality
        await page.fill('#username', 'admin');
        await page.fill('#password', 'admin123');
        await page.click('#login-form button[type="submit"]');
        await page.waitForTimeout(500);
        
        const isAppVisible = await page.$('#app:not(.hidden)') !== null;
        console.log(`App visible after login: ${isAppVisible}`);
        
        // Test 1: Waiter Table Assignment Functions
        console.log('\n--- Test 1: Waiter Table Assignment Functions ---');
        
        const hasAssignFunction = await page.evaluate(() => {
            return typeof App.assignTableToWaiter === 'function';
        });
        console.log(`assignTableToWaiter function exists: ${hasAssignFunction}`);
        
        const hasReleaseFunction = await page.evaluate(() => {
            return typeof App.releaseTableFromWaiter === 'function';
        });
        console.log(`releaseTableFromWaiter function exists: ${hasReleaseFunction}`);
        
        const hasCanAccessFunction = await page.evaluate(() => {
            return typeof App.canAccessTable === 'function';
        });
        console.log(`canAccessTable function exists: ${hasCanAccessFunction}`);
        
        const hasTakeTableFunction = await page.evaluate(() => {
            return typeof App.takeTable === 'function';
        });
        console.log(`takeTable function exists: ${hasTakeTableFunction}`);
        
        const hasGetTableInfoFunction = await page.evaluate(() => {
            return typeof App.getTableInfo === 'function';
        });
        console.log(`getTableInfo function exists: ${hasGetTableInfoFunction}`);
        
        // Test 2: Tables Data Structure (using Storage.getTables())
        console.log('\n--- Test 2: Tables Data Structure ---');
        
        const tables = await page.evaluate(() => {
            return Storage.getTables();
        });
        console.log(`Tables loaded: ${tables.length}`);
        
        // Test 3: Assign a table to the current waiter
        console.log('\n--- Test 3: Table Assignment ---');
        
        const assignResult = await page.evaluate(() => {
            const tables = Storage.getTables();
            const tableId = tables[0].id;
            const result = App.assignTableToWaiter(tableId);
            const updatedTables = Storage.getTables();
            const updatedTable = updatedTables.find(t => t.id === tableId);
            return {
                success: result,
                tableAssigned: !!updatedTable.assignedWaiterId,
                waiterId: updatedTable.assignedWaiterId,
                waiterName: updatedTable.assignedWaiterName,
                hasAssignmentFields: 'assignedWaiterId' in updatedTable && 'assignedWaiterName' in updatedTable
            };
        });
        
        console.log(`Table assigned successfully: ${assignResult.success}`);
        console.log(`Table has assignment: ${assignResult.tableAssigned}`);
        console.log(`Waiter ID: ${assignResult.waiterId}`);
        console.log(`Waiter name: ${assignResult.waiterName}`);
        console.log(`Table has assignment fields: ${assignResult.hasAssignmentFields}`);
        
        // Test 4: Can access assigned table
        console.log('\n--- Test 4: Access Control ---');
        
        const accessResult = await page.evaluate(() => {
            const tables = Storage.getTables();
            const tableId = tables[0].id;
            return App.canAccessTable(tableId);
        });
        
        console.log(`Can access assigned table: ${accessResult}`);
        
        // Test 5: Release table
        console.log('\n--- Test 5: Release Table ---');
        
        const releaseResult = await page.evaluate(() => {
            const tables = Storage.getTables();
            const tableId = tables[0].id;
            const result = App.releaseTableFromWaiter(tableId, true);
            const updatedTables = Storage.getTables();
            const updatedTable = updatedTables.find(t => t.id === tableId);
            return {
                success: result,
                tableReleased: !updatedTable.assignedWaiterId,
                tableAvailable: updatedTable.status === 'available'
            };
        });
        
        console.log(`Table released successfully: ${releaseResult.success}`);
        console.log(`Table assignment cleared: ${releaseResult.tableReleased}`);
        console.log(`Table status available: ${releaseResult.tableAvailable}`);
        
        // Test 6: Tables View
        console.log('\n--- Test 6: Tables View ---');
        await page.click('a[data-view="tables"]');
        await page.waitForTimeout(500);
        
        const tablesView = await page.$('#tables-view.active');
        console.log(`Tables view active: ${tablesView !== null}`);
        
        const tableCards = await page.$$('.table-card');
        console.log(`Table cards found: ${tableCards.length}`);
        
        // Test 7: POS View Table Select
        console.log('\n--- Test 7: POS View Table Select ---');
        await page.click('a[data-view="pos"]');
        await page.waitForTimeout(500);
        
        const tableSelect = await page.$('#table-select');
        console.log(`Table select exists: ${tableSelect !== null}`);
        
        if (tableSelect) {
            const options = await page.$$('#table-select option');
            console.log(`Options in table select: ${options.length}`);
        }
        
        // Test 8: Products View
        console.log('\n--- Test 8: Products View ---');
        await page.click('a[data-view="products"]');
        await page.waitForTimeout(500);
        
        const productsView = await page.$('#products-view.active');
        console.log(`Products view active: ${productsView !== null}`);
        
        // Open Add Product modal
        await page.click('#add-product-btn');
        await page.waitForTimeout(500);
        
        const modal = await page.$('#modal:not(.hidden)');
        console.log(`Add product modal opened: ${modal !== null}`);
        
        // Check image upload elements
        const uploadZone = await page.$('.image-upload-zone');
        console.log(`Image upload zone exists: ${uploadZone !== null}`);
        
        const fileInput = await page.$('.image-upload-input');
        console.log(`File input exists: ${fileInput !== null}`);
        
        // Close modal
        await page.click('.modal-close');
        await page.waitForTimeout(300);
        
        // Test 9: Console Errors
        console.log('\n--- Test 9: Console Errors ---');
        const criticalErrors = errors.filter(e => 
            !e.includes('favicon') && 
            !e.includes('404') &&
            !e.includes('net::')
        );
        
        if (criticalErrors.length === 0) {
            console.log('No critical errors found!');
        } else {
            criticalErrors.forEach(err => console.log(`ERROR: ${err}`));
        }
        
        console.log('\n=== Test Summary ===');
        const waiterAssignmentTests = hasAssignFunction && 
                                      hasReleaseFunction && 
                                      hasCanAccessFunction && 
                                      hasTakeTableFunction &&
                                      hasGetTableInfoFunction &&
                                      assignResult.success &&
                                      assignResult.tableAssigned &&
                                      assignResult.hasAssignmentFields &&
                                      accessResult &&
                                      releaseResult.success &&
                                      releaseResult.tableReleased;
        
        console.log(`Waiter Table Assignment Feature: ${waiterAssignmentTests ? 'PASSED' : 'FAILED'}`);
        console.log(`Image Upload Feature: ${uploadZone !== null && fileInput !== null ? 'PASSED' : 'FAILED'}`);
        console.log(`Overall test result: ${isAppVisible && tablesView !== null && waiterAssignmentTests ? 'PASSED' : 'FAILED'}`);
        
    } catch (err) {
        console.error('Test failed with error:', err.message);
    } finally {
        await browser.close();
    }
})();
