<#
.SYNOPSIS
    Generates Assets\oracle.ico (multi-size 16/32/48/256 PNG-in-ICO) using System.Drawing
    with the geometric split-orbital Oracle prism emblem.
#>
param(
    [string]$OutputPath = "$PSScriptRoot\oracle.ico"
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

function New-OracleBitmap([int]$Size) {
    $bmp = [System.Drawing.Bitmap]::new($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)

    [float]$pad = $Size * 0.055
    [float]$rectSize = $Size - ($pad * 2.0)
    [float]$radius = $Size * 0.235
    [float]$d = $radius * 2.0

    $path = [System.Drawing.Drawing2D.GraphicsPath]::new()
    $path.AddArc($pad, $pad, $d, $d, [float]180, [float]90)
    $path.AddArc([float]($pad + $rectSize - $d), $pad, $d, $d, [float]270, [float]90)
    $path.AddArc([float]($pad + $rectSize - $d), [float]($pad + $rectSize - $d), $d, $d, [float]0, [float]90)
    $path.AddArc($pad, [float]($pad + $rectSize - $d), $d, $d, [float]90, [float]90)
    $path.CloseFigure()

    $bgRect = [System.Drawing.RectangleF]::new($pad, $pad, $rectSize, $rectSize)
    $bgBrush = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
        $bgRect,
        [System.Drawing.Color]::FromArgb(255, 26, 34, 50),
        [System.Drawing.Color]::FromArgb(255, 11, 14, 20),
        [float]45.0
    )
    $g.FillPath($bgBrush, $path)

    [float]$borderWidth = [Math]::Max(1.0, $Size * 0.025)
    $borderPen = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(255, 38, 48, 68), $borderWidth)
    $g.DrawPath($borderPen, $path)

    [float]$cx = $Size / 2.0
    [float]$cy = $Size / 2.0

    # Outer split orbital arcs (cyan -> emerald)
    [float]$arcR = $Size * 0.295
    [float]$arcX = $cx - $arcR
    [float]$arcY = $cy - $arcR
    [float]$arcD = $arcR * 2.0
    $arcRect = [System.Drawing.RectangleF]::new($arcX, $arcY, $arcD, $arcD)
    $arcBrush = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
        $arcRect,
        [System.Drawing.Color]::FromArgb(255, 56, 189, 248),
        [System.Drawing.Color]::FromArgb(255, 52, 211, 153),
        [float]45.0
    )
    [float]$arcWidth = [Math]::Max(1.5, $Size * 0.052)
    $arcPen = [System.Drawing.Pen]::new($arcBrush, $arcWidth)
    $arcPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $arcPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round

    $g.DrawArc($arcPen, $arcRect, [float]215, [float]110)
    $g.DrawArc($arcPen, $arcRect, [float]35, [float]110)

    # Subtle inner aperture ring
    [float]$innerR = $Size * 0.172
    [float]$innerX = $cx - $innerR
    [float]$innerY = $cy - $innerR
    [float]$innerD = $innerR * 2.0
    [float]$innerWidth = [Math]::Max(1.0, $Size * 0.016)
    $innerPen = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(95, 56, 189, 248), $innerWidth)
    $g.DrawEllipse($innerPen, $innerX, $innerY, $innerD, $innerD)

    # Faceted geometric prism diamond core
    [float]$coreR = $Size * 0.125
    [float]$coreTop = $cy - $coreR
    [float]$coreRight = $cx + $coreR
    [float]$coreBottom = $cy + $coreR
    [float]$coreLeft = $cx - $coreR
    [float]$coreD = $coreR * 2.0

    $diamond = [System.Drawing.PointF[]]@(
        [System.Drawing.PointF]::new($cx, $coreTop),
        [System.Drawing.PointF]::new($coreRight, $cy),
        [System.Drawing.PointF]::new($cx, $coreBottom),
        [System.Drawing.PointF]::new($coreLeft, $cy)
    )
    $coreRect = [System.Drawing.RectangleF]::new($coreLeft, $coreTop, $coreD, $coreD)
    $coreBrush = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
        $coreRect,
        [System.Drawing.Color]::FromArgb(255, 224, 242, 254),
        [System.Drawing.Color]::FromArgb(255, 52, 211, 153),
        [float]45.0
    )
    $g.FillPolygon($coreBrush, $diamond)

    # Dark center pupil cutout
    [float]$dotR = $Size * 0.032
    [float]$dotX = $cx - $dotR
    [float]$dotY = $cy - $dotR
    [float]$dotD = $dotR * 2.0
    $dotBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(255, 11, 14, 20))
    $g.FillEllipse($dotBrush, $dotX, $dotY, $dotD, $dotD)

    $dotBrush.Dispose()
    $coreBrush.Dispose()
    $innerPen.Dispose()
    $arcPen.Dispose()
    $arcBrush.Dispose()
    $borderPen.Dispose()
    $bgBrush.Dispose()
    $path.Dispose()
    $g.Dispose()
    return $bmp
}

$sizes = @(16, 32, 48, 256)
$pngStreams = [System.Collections.Generic.List[byte[]]]::new()
foreach ($s in $sizes) {
    $bmp = New-OracleBitmap $s
    $ms = [System.IO.MemoryStream]::new()
    $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $pngStreams.Add($ms.ToArray())
    $ms.Dispose()
    $bmp.Dispose()
}

$outDir = Split-Path -Parent $OutputPath
if ($outDir -and -not (Test-Path $outDir)) {
    New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}

$fs = [System.IO.File]::Open($OutputPath, [System.IO.FileMode]::Create)
$bw = [System.IO.BinaryWriter]::new($fs)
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
