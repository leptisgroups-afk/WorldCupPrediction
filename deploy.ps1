# Automated Deployment Script for AWS EC2 (Amazon Linux 2023)
# Usage: .\deploy.ps1

$ServerIP = "13.60.23.206"
$PemPath = "D:\LeptisGroup\WorldCup.pem"
$RemoteUser = "ec2-user"
$RemoteDir = "/home/ec2-user/leptis-world-cup"
$LocalArchive = "deploy-package.tar.gz"

Write-Host "====== Starting Deployment to worldcup.leptisgroups.com ======" -ForegroundColor Cyan

# Step 1: Compress local workspace files
Write-Host "[1/5] Compressing project files locally..." -ForegroundColor Yellow
if (Test-Path $LocalArchive) {
    Remove-Item $LocalArchive -Force
}
tar --exclude="node_modules" --exclude=".next" --exclude=".git" --exclude="deploy-package.tar.gz" --exclude="leptis-world-cup.tar.gz" --exclude=".env" --exclude=".env.*" --exclude="prod.env" -czf $LocalArchive .

if (-not (Test-Path $LocalArchive)) {
    Write-Error "Failed to create local compression archive!"
    exit 1
}

# Step 2: Upload archive to EC2 instance
Write-Host "[2/5] Uploading package to EC2 server ($ServerIP)..." -ForegroundColor Yellow
scp -i $PemPath -o StrictHostKeyChecking=no $LocalArchive "${RemoteUser}@${ServerIP}:/home/ec2-user/"

if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to upload archive via SCP!"
    Remove-Item $LocalArchive -Force
    exit 1
}
Remove-Item $LocalArchive -Force

# Step 3: Extract and install on EC2
Write-Host "[3/5] Extracting package and installing dependencies on server..." -ForegroundColor Yellow
$SSH_Command1 = "mkdir -p $RemoteDir && tar -xzf /home/ec2-user/$LocalArchive -C $RemoteDir && rm -f /home/ec2-user/$LocalArchive && cd $RemoteDir && npm install"
ssh -i $PemPath -o StrictHostKeyChecking=no "${RemoteUser}@${ServerIP}" $SSH_Command1

if ($LASTEXITCODE -ne 0) {
    Write-Error "Server extraction or npm install failed!"
    exit 1
}

# Step 4: Run database migrations & seed database
Write-Host "[4/5] Running database migrations on server..." -ForegroundColor Yellow
$SSH_Command2 = "cd $RemoteDir && npx prisma generate && npx prisma db push"
ssh -i $PemPath -o StrictHostKeyChecking=no "${RemoteUser}@${ServerIP}" $SSH_Command2

if ($LASTEXITCODE -ne 0) {
    Write-Error "Database migration push failed!"
    exit 1
}

# Step 5: Build Next.js application & restart PM2 daemon
Write-Host "[5/5] Compiling production build and restarting server..." -ForegroundColor Yellow
$SSH_Command3 = "cd $RemoteDir && npm run build && pm2 restart leptis-world-cup"
ssh -i $PemPath -o StrictHostKeyChecking=no "${RemoteUser}@${ServerIP}" $SSH_Command3

if ($LASTEXITCODE -ne 0) {
    Write-Error "Application build or PM2 restart failed!"
    exit 1
}

Write-Host "====== Deployment Successfully Completed! ======" -ForegroundColor Green
Write-Host "Visit: https://worldcup.leptisgroups.com/" -ForegroundColor Green
