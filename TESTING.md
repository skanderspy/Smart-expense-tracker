# Testing Data Persistence Across Container Instances

This guide will help you verify that data persists correctly across container restarts and recreations.

## Prerequisites

- Docker and Docker Compose installed
- All containers stopped: `docker-compose down`

## Test 1: Basic Container Restart

### Steps:

1. **Start the containers**
   ```bash
   docker-compose up -d
   ```

2. **Wait for services to be ready** (about 30 seconds)
   ```bash
   docker-compose logs -f backend
   # Wait for "Database connection successful" message
   ```

3. **Access the application**
   - Open http://localhost:3000 in your browser
   - Verify the frontend loads successfully

4. **Add test data**
   - Click "Add Expense" button
   - Add 2-3 expenses with different categories and amounts
   - Verify they appear in the expense list

5. **Stop the containers**
   ```bash
   docker-compose down
   ```

6. **Restart the containers**
   ```bash
   docker-compose up -d
   ```

7. **Verify data persistence**
   - Open http://localhost:3000
   - **Expected Result**: All previously added expenses should still be visible
   - **Success Criteria**: No data loss after container restart

## Test 2: Container Recreation

### Steps:

1. **Start fresh** (if not already running)
   ```bash
   docker-compose up -d
   ```

2. **Add more test data**
   - Add 3-5 expenses across different categories
   - Note the total count and categories

3. **Remove containers completely**
   ```bash
   docker-compose down
   ```

4. **Rebuild and start containers**
   ```bash
   docker-compose up -d --build
   ```

5. **Verify data persistence**
   - Open http://localhost:3000
   - **Expected Result**: All expenses from step 2 should still be present
   - **Success Criteria**: Data survives complete container recreation

## Test 3: Multiple Browser Sessions

### Steps:

1. **Ensure containers are running**
   ```bash
   docker-compose up -d
   ```

2. **Open multiple browsers**
   - Open http://localhost:3000 in Chrome
   - Open http://localhost:3000 in Firefox (or another browser)
   - Open http://localhost:3000 in an incognito/private window

3. **Add expense in Browser 1**
   - Add a new expense in Chrome
   - Note the details

4. **Verify in Browser 2**
   - Refresh the page in Firefox
   - **Expected Result**: The new expense should appear
   - **Success Criteria**: Data is shared across all browser sessions

5. **Test concurrent updates**
   - Add an expense in Browser 1
   - Simultaneously add a different expense in Browser 2
   - Refresh both browsers
   - **Expected Result**: Both expenses should be visible in both browsers

## Test 4: API Health Check

### Steps:

1. **Check backend health**
   ```bash
   curl http://localhost:5000/health
   ```
   
   **Expected Response:**
   ```json
   {
     "status": "ok",
     "database": "connected"
   }
   ```

2. **Check API endpoints directly**
   ```bash
   # Get all expenses
   curl http://localhost:5000/api/expenses
   
   # Get category spending
   curl http://localhost:5000/api/expenses/categories
   ```

## Test 5: Database Volume Inspection

### Steps:

1. **Inspect the PostgreSQL volume**
   ```bash
   docker volume inspect smart-expense-tracker_postgres_data
   ```

2. **Verify volume exists and has data**
   - Check the "Mountpoint" in the output
   - Note the volume name

3. **Check database directly** (optional)
   ```bash
   docker-compose exec db psql -U postgres -d expense_tracker -c "SELECT COUNT(*) FROM expenses;"
   ```
   
   **Expected Result**: Should show the count of expenses in the database

## Test 6: Complete Data Wipe and Recovery

### Steps:

1. **Backup current data** (optional but recommended)
   ```bash
   docker-compose exec db pg_dump -U postgres expense_tracker > backup.sql
   ```

2. **Remove everything including volumes**
   ```bash
   docker-compose down -v
   ```

3. **Verify data is gone**
   ```bash
   docker volume ls | grep postgres_data
   # Should show no results
   ```

4. **Start fresh**
   ```bash
   docker-compose up -d
   ```

5. **Verify clean state**
   - Open http://localhost:3000
   - **Expected Result**: No expenses should be present (fresh database)
   - Add new expenses to verify the system works

## Troubleshooting

### Frontend can't connect to backend

**Symptoms**: Loading spinner never stops, no expenses appear, console errors

**Solutions**:
1. Check backend is running:
   ```bash
   docker-compose logs backend
   ```

2. Check backend health:
   ```bash
   curl http://localhost:5000/health
   ```

3. Verify network connectivity:
   ```bash
   docker-compose exec frontend ping backend
   ```

### Database connection errors

**Symptoms**: Backend logs show "Database connection failed"

**Solutions**:
1. Check database is running:
   ```bash
   docker-compose logs db
   ```

2. Verify database is ready:
   ```bash
   docker-compose exec db pg_isready -U postgres
   ```

3. Run migrations manually:
   ```bash
   docker-compose exec backend npm run migrate
   ```

### Port conflicts

**Symptoms**: "Port already in use" errors

**Solutions**:
1. Check what's using the ports:
   ```bash
   # Windows
   netstat -ano | findstr :3000
   netstat -ano | findstr :5000
   netstat -ano | findstr :5432
   ```

2. Modify ports in `docker-compose.yml` if needed

### Data not persisting

**Symptoms**: Expenses disappear after container restart

**Solutions**:
1. Verify volume exists:
   ```bash
   docker volume ls | grep postgres_data
   ```

2. Check volume is mounted:
   ```bash
   docker-compose exec db df -h | grep postgresql
   ```

3. Verify migrations ran:
   ```bash
   docker-compose exec backend npm run migrate
   ```

## Success Criteria Summary

✅ Data persists after `docker-compose down` and `docker-compose up`
✅ Data persists after `docker-compose down` and `docker-compose up --build`
✅ Multiple browser sessions see the same data
✅ API health check returns "ok" status
✅ PostgreSQL volume exists and contains data
✅ Expenses can be created, read, updated, and deleted
✅ Category spending calculations work correctly
✅ No console errors in browser developer tools

## Performance Benchmarks

- **Initial page load**: < 2 seconds
- **Add expense**: < 500ms
- **Load expenses list**: < 1 second
- **Category spending calculation**: < 500ms
- **Container startup time**: 20-30 seconds (first time), 10-15 seconds (subsequent)

## Next Steps

After successful testing:

1. Consider setting up automated backups for the PostgreSQL volume
2. Implement user authentication if needed
3. Add data export/import functionality
4. Set up monitoring and logging
5. Configure production environment variables
6. Set up CI/CD pipeline for automated deployments
