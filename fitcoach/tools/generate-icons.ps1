Add-Type -AssemblyName System.Drawing
$sizes = @(72, 96, 128, 144, 152, 192, 384, 512)
$baseDir = [System.IO.Path]::GetFullPath("public\assets\icons")

if (-not (Test-Path $baseDir)) {
    New-Item -ItemType Directory -Path $baseDir -Force | Out-Null
}

function Create-Icon([int]$size, [string]$fileName) {
    $fullPath = Join-Path $baseDir $fileName
    if (Test-Path $fullPath) {
        Remove-Item $fullPath -Force
    }

    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

    # Background #080a0f
    $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 8, 10, 15))
    $g.FillRectangle($bgBrush, 0, 0, $size, $size)

    # Accent Shield/Rounded Rect in #1D9E75
    $pad = [int]($size * 0.12)
    $innerSize = $size - (2 * $pad)
    $shieldBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 29, 158, 117))
    
    # Draw rounded badge / shield
    $corner = [int]($size * 0.22)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddArc($pad, $pad, $corner, $corner, 180, 90)
    $path.AddArc($pad + $innerSize - $corner, $pad, $corner, $corner, 270, 90)
    $path.AddArc($pad + $innerSize - $corner, $pad + $innerSize - $corner, $corner, $corner, 0, 90)
    $path.AddArc($pad, $pad + $innerSize - $corner, $corner, $corner, 90, 90)
    $path.CloseFigure()
    $g.FillPath($shieldBrush, $path)

    # Draw "FC" Text in White
    $fontSize = [float]($size * 0.36)
    $font = New-Object System.Drawing.Font("Arial", $fontSize, [System.Drawing.FontStyle]::Bold)
    $textBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 255, 255))
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $sf.LineAlignment = [System.Drawing.StringAlignment]::Center

    $textRect = New-Object System.Drawing.RectangleF(0, 0, [float]$size, [float]$size)
    $g.DrawString("FC", $font, $textBrush, $textRect, $sf)

    # Cleanup
    $font.Dispose()
    $textBrush.Dispose()
    $shieldBrush.Dispose()
    $bgBrush.Dispose()
    $path.Dispose()
    $g.Dispose()

    $bmp.Save($fullPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

foreach ($s in $sizes) {
    Create-Icon $s "icon-${s}x${s}.png"
}
# Badge for FCM
Create-Icon 72 "badge-72x72.png"

Get-ChildItem $baseDir | Select-Object Name, Length
