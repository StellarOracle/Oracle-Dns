<#
.SYNOPSIS
    Generates Assets\oracle.ico (multi-size 16/32/48/256 PNG-in-ICO) using System.Drawing
    without requiring ImageMagick or external tools on Windows.
#>
param(
    [string]$OutputPath = "$PSScriptRoot\oracle.ico"
)

Add-Type -AssemblyName System.Drawing

function New-OracleBitmap([int]$Size) {
    $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.Clear([System.Drawing.Color]::Transparent)

    $pad = [float]($Size * 0.06)
    $rectSize = [float]($Size - ($pad * 2))
    $radius = [float]($Size * 0.22)

    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $radius * 2
    $path.AddArc($pad, $pad, $d, $d, 180, 90)
    $path.AddArc($pad + $rectSize - $d, $pad, $d, $d, 270, 90)
    $path.AddArc($pad + $rectSize - $d, $pad + $rectSize - $d, $d, $d, 0, 90)
    $path.AddArc($pad, $pad + $rectSize - $d, $d, $d, 90, 90)
    $path.CloseFigure()

    $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 11, 13, 16))
    $g.FillPath($bgBrush, $path)

    $borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 30, 41, 59), [Math]::Max(1, [float]($Size * 0.03)))
    $g.DrawPath($borderPen, $path)

    $cyan = [System.Drawing.Color]::FromArgb(255, 34, 211, 238)
    $eyePen = New-Object System.Drawing.Pen($cyan, [Math]::Max(1.5, [float]($Size * 0.055)))
    $eyePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $eyePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round

    $cx = [float]($Size / 2.0)
    $cy = [float]($Size / 2.0)
    $w = [float]($Size * 0.70)
    $h = [float]($Size * 0.42)
    $g.DrawArc($eyePen, $cx - $w / 2, $cy - $h / 2, $w, $h, 195, 150)
    $g.DrawArc($eyePen, $cx - $w / 2, $cy - $h / 2, $w, $h, 15, 150)

    $irisR = [float]($Size * 0.14)
    $g.DrawEllipse($eyePen, $cx - $irisR, $cy - $irisR, $irisR * 2, $irisR * 2)

    $pupilR = [float]($Size * 0.065)
    $pupilBrush = New-Object System.Drawing.SolidBrush($cyan)
    $g.FillEllipse($pupilBrush, $cx - $pupilR, $cy - $pupilR, $pupilR * 2, $pupilR * 2)

    $g.Dispose()
    return $bmp
}

$sizes = @(16, 32, 48, 256)
$pngStreams = @()
foreach ($s in $sizes) {
    $bmp = New-OracleBitmap $s
    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $pngStreams += ,$ms.ToArray()
    $ms.Dispose()
    $bmp.Dispose()
}

$fs = [System.IO.File]::Open($OutputPath, [System.IO.FileMode]::Create)
$bw = New-Object System.IO.BinaryWriter($fs)
# ICONDIR header
$bw.Write([uint16]0)
$bw.Write([uint16]1)
$bw.Write([uint16]$sizes.Count)

$offset = 6 + (16 * $sizes.Count)
for ($i = 0; $i -lt $sizes.Count; $i++) {
    $sz = $sizes[$i]
    $data = $pngStreams[$i]
    $bw.Write([byte]($sz -band 0xFF))
    $bw.Write([byte]($sz -band 0xFF))
    $bw.Write([byte]0)
    $bw.Write([byte]0)
    $bw.Write([uint16]1)
    $bw.Write([uint16]32)
    $bw.Write([uint32]$data.Length)
    $bw.Write([uint32]$offset)
    $offset += $data.Length
}
foreach ($data in $pngStreams) {
    $bw.Write($data)
}
$bw.Dispose()
$fs.Dispose()
Write-Host "Generated $OutputPath"
