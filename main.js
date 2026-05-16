import * as THREE from 'three';
import { GUI } from './lib/lil-gui.module.min.js';
import { VertexNormalsHelper } from './lib/VertexNormalsHelper.js';

let camera, scene, renderer, stats, material, timer;
let mouseX = 0, mouseY = 0;
var mouse = { x: 0, y: 0 }; //переменная для хранения координат мыши

let windowHalfX = window.innerWidth / 2;
let windowHalfY = window.innerHeight / 2;

var keyboard;


//===================
var triangleMesh;
var geometry = new THREE.BufferGeometry();

var time = 0.0;

var targetList = [];

//===================
var P_TABLE_SIZE = 256;

var TERRAIN_MAX_HEIGHT = 90;
var TERRAIN_MIN_HEIGHT = 0;

var TEXTURE_SIZE = 512;
var GRID_SIZE = 4;
var PIX_PER_CELL = TEXTURE_SIZE / GRID_SIZE;

var OCTAVES = 8;
//===================

var texture = null;
var colorTexture = null;
var colorMap = true;
var data = null;

var grid = [];

var P;
//===================

var N = TEXTURE_SIZE;
var radius = N*0.8;
var center = new THREE.Vector3(N/2, 0, N/2);

var angle = 0.0;

var wireframeMode = false;


const gui = new GUI(  );




init();

function init() {

    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 2, 3000);
    //camera.position.z = 100;


    timer = new THREE.Timer();
    timer.connect(document);

    scene = new THREE.Scene();

    //===================

    var x = center.x + radius * Math.cos(angle);
    var z = center.z + radius * Math.sin(angle);

    camera.position.set(x, N/2, z);
    camera.lookAt(center);

    //===================

    renderer = new THREE.WebGLRenderer();

    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setAnimationLoop(animate);
    //   renderer.setClearColor( 0x000000ff, 1);
    document.body.appendChild(renderer.domElement);

    keyboard = new THREEx.KeyboardState();

    document.body.style.touchAction = 'none';
    document.body.addEventListener('pointermove', onPointerMove);
    document.body.addEventListener('mousedown',onDocumentMouseDown,false);

    //

    window.addEventListener('resize', onWindowResize);

    //===================

    const directionalLight = new THREE.DirectionalLight( 0xffffff, 2 );
    scene.add( directionalLight );

    WhiteNoiseTexture();
    createPlane();

    //===================

    createPanel();
}

function onWindowResize() 
{
    windowHalfX = window.innerWidth / 2;
    windowHalfY = window.innerHeight / 2;

    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);
}

function onDocumentMouseDown( event ) 
{
    //определение позиции мыши 
    mouse.x = ( event.clientX / window.innerWidth ) * 2 - 1; 
    mouse.y = -( event.clientY / window.innerHeight ) * 2 + 1; 
    
    //создание луча, исходящего из позиции камеры и проходящего сквозь позицию курсора мыши 
    var vector = new THREE.Vector3( mouse.x, mouse.y, 1 ); 
    vector.unproject(camera); 
    var ray = new THREE.Raycaster( camera.position, vector.sub( camera.position ).normalize() ); 
    
    // создание массива для хранения объектов, с которыми пересечётся луч 
    var intersects = ray.intersectObjects( targetList ); 
    
    // если луч пересёк какой-либо объект из списка targetList 
    if ( intersects.length > 0 ) 
    { 
        //печать списка полей объекта 
        //console.log(intersects[0]); 

        var i1 = Math.floor(intersects[0].point.z);
                
        var j1 = Math.floor(intersects[0].point.x);
        
        if (i1 < 10) i1 += 10;
        if (i1 > N-10) i1 -= 10;

        if (j1 < 10) j1 += 10;
        if (j1 > N-10) j1 -= 10;

        for(var i=-3;i<4;i++)
        {
            for(var j=-3;j<4;j++)
            {
                //if ((i+i1+3)+(j+j1+3)*N < 5 || ((i+i1+3)+(j+j1+3)*N) >= n.length-5)
                //    continue;

                var v=DROP_POWER-i*i-j*j;
                            
                if (v<0.0)
                    v=0.0;

                n[(i+i1+3)+(j+j1+3)*N].y -= v*0.6;
            }
        }
    }
}

function onPointerMove(event) 
{
    if (event.isPrimary === false) return;

    mouseX = event.clientX - windowHalfX;
    mouseY = event.clientY - windowHalfY;
}

function animate() 
{
    timer.update();

    if (keyboard.pressed('left')) {

        angle += Math.PI / 4 * timer.getDelta();
        var x = center.x + radius * Math.cos(angle);
        var z = center.z + radius * Math.sin(angle);
            camera.position.set(x, N/2, z);
        camera.lookAt(center);
    }
    if (keyboard.pressed('right')) {
        angle -= Math.PI / 4 * timer.getDelta();
        var x = center.x + radius * Math.cos(angle);
        var z = center.z + radius * Math.sin(angle);
            camera.position.set(x, N/2, z);
        camera.lookAt(center);
    }

    render();
}

function render() 
{

    renderer.render(scene, camera);

}

function createPlane(heightMap = null, color = null)
{
    var vertices = []; //
    var faces = [];    //
    var uvs = [];

    // Создание структуры для хранения вершин
    //geometry = new THREE.BufferGeometry();

    for (var i = 0; i < N; i++)
    for (var j = 0; j < N; j++)
    {
        var h = 0.0;

        if (heightMap != null)
        {
            h = heightMap[((i+j*N)*4)]/255.0; //* TERRAIN_MAX_HEIGHT;

            h = (h * (TERRAIN_MAX_HEIGHT - TERRAIN_MIN_HEIGHT)) + TERRAIN_MIN_HEIGHT;
        }

        // Добавление координат вершин в массив вершин
        vertices.push( i, h, j);
        //colors.push(i/N, 0, j/N); //
        //Добавление текстурных координат для каждой вершины
        uvs.push(i/(N-1), j/(N-1));
    }

    //Добавление индексов (порядок соединения вершин) в массив индексов
    for (var i = 0; i < N-1; i++)
    for (var j = 0; j < N-1; j++)
    {
        var ind1 = i+j*N;
        var ind2 = (i+1)+j*N;
        var ind3 = i+(j+1)*N;
        var ind4 = (i+1)+(j+1)*N;

        faces.push(ind1, ind2, ind3);
        faces.push(ind2, ind4, ind3);
    }

    //Добавления массивов вершин, индексов и текстурных координат в геометрию

    geometry.setAttribute( 'position', new THREE.Float32BufferAttribute( vertices, 3 ) );
    geometry.setIndex( faces );
    geometry.setAttribute( 'uv', new THREE.Float32BufferAttribute( uvs, 2 ) );

    geometry.computeVertexNormals();
    
    
    // Повторить текстуру 10х10 раз
    //tex.repeat.set( 10, 10 );

    if (color != null && colorMap == true) 
    {
        var triangleMaterial = new THREE.MeshLambertMaterial({
            map: color,
            wireframe: wireframeMode,
            color: 0xffffff,
            side: THREE.DoubleSide
        });
    } else 
    {
        var triangleMaterial = new THREE.MeshLambertMaterial({
            map: texture,
            wireframe: wireframeMode,
            color: 0xffffff,
            side: THREE.DoubleSide
        });
    }
    
    if (triangleMesh != null)
    {
        scene.remove(triangleMesh);
        triangleMesh.geometry.dispose();
        triangleMesh.material.dispose();
        triangleMesh = null;
        //triangleMesh.dispose();
    }
    
    // Создание объекта и установка его в определённую позицию
    triangleMesh = new THREE.Mesh(geometry, triangleMaterial);
    triangleMesh.position.set(0.0, 0.0, 0.0);

    // Добавление объекта в сцену
    scene.add(triangleMesh);

}


function createPanel() 
{
    //================================================================================
    var settings = { TextureSize: TEXTURE_SIZE, TerrainMaxHeight: TERRAIN_MAX_HEIGHT, GridSize: GRID_SIZE, Wireframe_Mode: false}
/*
    gui.add( settings, 'Viscosity', 0.01, 0.1, 0.01 ).onChange( value => {
        VISCOSITY = value;
    } ); // min, max

    gui.add( settings, 'Drop_Power', 1, 50, 1 ).onChange( value => {
        DROP_POWER = value;
    } ); // min, max, step

        
    gui.add( settings, 'Drops_Per_Second', 0, 30, 1 ).onChange( value => {
        DROPS_PER_SECOND = value;
    } ); // min, max, step


    var TERRAIN_MAX_HEIGHT = 90;
var TERRAIN_MIN_HEIGHT = 10;

var TEXTURE_SIZE = 512;
var GRID_SIZE = 4;
var PIX_PER_CELL = TEXTURE_SIZE / GRID_SIZE;

var OCTAVES = 8;
//*/

    gui.add(settings, 'TextureSize', 64, 512, 32).onChange(value => {
        TEXTURE_SIZE = value;
        PIX_PER_CELL = TEXTURE_SIZE / GRID_SIZE;
        N = TEXTURE_SIZE;

        radius = N * 0.8;
        center.set(N / 2, 0, N / 2);
        
        WhiteNoiseTexture();

        var x = center.x + 0 * Math.cos(0);
        var z = center.z + 0 * Math.sin(0);

        camera.position.set(x, N, z);
        camera.lookAt(center);

        createPlane();
    });

    gui.add(settings, 'TerrainMaxHeight', 8, 128, 1).onChange(value => {
        TERRAIN_MAX_HEIGHT = value;
        createPlane(data, colorTexture);

        var x = center.x + radius * Math.cos(0);
        var z = center.z + radius * Math.sin(0);

        camera.position.set(x, N/2, z);
        camera.lookAt(center);
    });

    gui.add(settings, 'GridSize', 4, 32, 2).onChange(value => {
        GRID_SIZE = value;
        PIX_PER_CELL = TEXTURE_SIZE / GRID_SIZE;
    });

    gui.add( settings, 'Wireframe_Mode' ).onChange( value => {
        wireframeMode = value;
        triangleMesh.material.wireframe = value;
    } );

    const button0 = {        
        WhiteNoise: function() 
        { 
            if (colorTexture != null) colorTexture.dispose(); 
            colorTexture = null; 
            WhiteNoiseTexture(); 
            createPlane(null);
        }
    };
    
    gui.add( button0, 'WhiteNoise' ); // Button

    //==================================ValueNoise=====================================
    const folder1 = gui.addFolder( 'ValueNoise' );

    const button2 = {        
        ValueNoise: function() 
        { 
            if (colorTexture != null) colorTexture.dispose(); 
            colorTexture = null; 
            ValueNoiseTexture(); 
            createPlane(null); 
        }
    };
    
    folder1.add( button2, 'ValueNoise' ); // Button

    const button3 = {        
        ValueNoiseFade: function() 
        { 
            if (colorTexture != null) colorTexture.dispose(); 
            colorTexture = null; 
            ValueNoiseTexture(true); 
            createPlane(null); 
        }
    };
    
    folder1.add( button3, 'ValueNoiseFade' ); // Button
    //================================================================================

        
    //==================================PerlinNoise=====================================
    const folder2 = gui.addFolder( 'PerlinNoise' );

    var perlinSettings = { Octaves: OCTAVES, ColorMap: colorMap}

    folder2.add(perlinSettings, 'Octaves', 1, 16, 1).onChange(value => {
        OCTAVES = value;        
    });

    folder2.add( perlinSettings, 'ColorMap' ).onChange( value => {
        colorMap = value;
        createPlane(data, colorTexture);
    } );

    const button4 = {        
        PerlinNoise: function() { colorTexture = null; perlinNoise(); createPlane(null); }
    };
    
    folder2.add( button4, 'PerlinNoise' ); // Button

    const button5 = {        
        PerlinNoiseFBM: function() { colorTexture = null; perlinNoiseFBM(); createPlane(null); }
    };
    
    folder2.add( button5, 'PerlinNoiseFBM' ); // Button

    //================================================================================
        
    const button1 = {        
        CreateTerrain: function() { createPlane(data, colorTexture) }
    };
    
    gui.add( button1, 'CreateTerrain' ); // Button

    //================================================================================

}

function WhiteNoiseTexture()
{
    const width = TEXTURE_SIZE, height = TEXTURE_SIZE;
    data = new Uint8Array( width * height * 4); // RGB

    for (var i = 0; i < data.length; i+=4)
    {

        var color = Math.random() * 255;
        data[i] = color;
        data[i+1] = color;
        data[i+2] = color;
        data[i+3] = 255;
    }

    texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
    texture.needsUpdate = true;

    var x = center.x + 0 * Math.cos(0);
    var z = center.z + 0 * Math.sin(0);

    camera.position.set(x, N, z);

    camera.lookAt(center);
}

function Lerp(k, c1, c2) {
	return c1 + k*(c2-c1);
}

function Fade(t) {
	return 6*t*t*t*t*t - 15*t*t*t*t + 10*t*t*t;
}

function ValueNoiseTexture(fade = false)
{
    grid = [];

    for (var i = 0; i < GRID_SIZE*GRID_SIZE; i++)
    {
        grid[i] = Math.random() * 256;
    }

    //================================================
    const width = TEXTURE_SIZE, height = TEXTURE_SIZE;
    data = new Uint8Array( width * height * 4); // RGBA

    for (var i = 0; i < data.length; i+=4)
    {

        var ind = i/4;
        var tx = ind%TEXTURE_SIZE;
        var ty = (ind/TEXTURE_SIZE);

        var gx = Math.floor(tx/PIX_PER_CELL);
        var gy = Math.floor(ty/PIX_PER_CELL) 
//==============================================================
        ind = gx+gy*GRID_SIZE;

        var color1 = grid[ind];

        ind = ((gx+1)%GRID_SIZE)+gy*GRID_SIZE;

        var color2 = grid[ind];

        ind = (gx)+((gy+1)%GRID_SIZE)*GRID_SIZE;

        var color3 = grid[ind];

        ind = ((gx+1)%GRID_SIZE)+((gy+1)%GRID_SIZE)*GRID_SIZE;

        var color4 = grid[ind];

        var k = (tx/PIX_PER_CELL) - Math.floor(tx/PIX_PER_CELL);

        if (fade == true)
            k = Fade(k);
        
        var mcolor1 = Lerp(k,color1, color2);
        var mcolor2 = Lerp(k,color3, color4);
        
        k = (ty/PIX_PER_CELL) - Math.floor(ty/PIX_PER_CELL);

        if (fade == true)
            k = Fade(k);

        var color = Lerp(k,mcolor1, mcolor2);
//==============================================================

        data[i] = color;
        data[i+1] = color;
        data[i+2] = color;
        data[i+3] = 255;
    }

    if (texture != null) texture.dispose();
    texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
    texture.needsUpdate = true;

    var x = center.x + 0 * Math.cos(0);
    var z = center.z + 0 * Math.sin(0);

    camera.position.set(x, N, z);

    camera.lookAt(center);
}


function Shuffle(tab)
{
	for(let e = tab.length-1; e > 0; e--)
    {					
        let index = Math.round(Math.random()*(e-1)),
						
        temp  = tab[e];										
        tab[e] = tab[index];					
        tab[index] = temp;
				
    }			
}

function MakePermutation()
{				
    let P = [];
				
    for(let i = 0; i < P_TABLE_SIZE; i++)
        P.push(i);				
				
    Shuffle(P);        
				
    for(let i = 0; i < P_TABLE_SIZE; i++)
        P.push(P[i]);
				
        return P;
}
			

function Noise2D(x, y, pixelPerCell)
{

    x = x / pixelPerCell;
    y = y / pixelPerCell;

    //----------------------

	let X = Math.floor(x)%P_TABLE_SIZE;
	let Y = Math.floor(y)%P_TABLE_SIZE;

	let xf = (x)-Math.floor(x);
	let yf = (y)-Math.floor(y);



				let topRight = new Vector2(xf-1.0, yf-1.0);
				let topLeft = new Vector2(xf, yf-1.0);
				let bottomRight = new Vector2(xf-1.0, yf);
				let bottomLeft = new Vector2(xf, yf);

                
				//Select a value in the array for each of the 4 corners
				let valueTopRight = P[P[X+1]+Y+1];
				let valueTopLeft = P[P[X]+Y+1];
				let valueBottomRight = P[P[X+1]+Y];
				let valueBottomLeft = P[P[X]+Y];
				
				let dotTopRight = topRight.dot(getConstantVector(valueTopRight));
				let dotTopLeft = topLeft.dot(getConstantVector(valueTopLeft));
				let dotBottomRight = bottomRight.dot(getConstantVector(valueBottomRight));
				let dotBottomLeft = bottomLeft.dot(getConstantVector(valueBottomLeft));
				
				let u = Fade(xf);
				let v = Fade(yf);
				
				return Lerp(u,
							Lerp(v, dotBottomLeft, dotTopLeft),
							Lerp(v, dotBottomRight, dotTopRight)
						);

}

function perlinNoise()
{
    P = MakePermutation();

    //================================================
    const width = TEXTURE_SIZE, height = TEXTURE_SIZE;
    data = new Uint8Array( width * height * 4); // RGBA

    for (var i = 0; i < data.length; i+=4)
    {

        var ind = i/4;
        var tx = ind%TEXTURE_SIZE;
        var ty = Math.floor(ind/TEXTURE_SIZE);

//==============================================================
        var color = Noise2D(tx, ty, PIX_PER_CELL);

        color = Math.floor(((color*0.5) + 0.5) * 255);
        //if (color < 128) color = 128;//(128 - color) / 30;

//==============================================================

        data[i] = color;
        data[i+1] = color;
        data[i+2] = color;
        data[i+3] = 255;
    }

    if (texture != null) texture.dispose();
    texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
    texture.needsUpdate = true;

    var x = center.x + 0 * Math.cos(0);
    var z = center.z + 0 * Math.sin(0);

    camera.position.set(x, N, z);

    camera.lookAt(center);
}

function perlinNoiseFBM()
{
    P = MakePermutation();

    //================================================
    const width = TEXTURE_SIZE, height = TEXTURE_SIZE;
    data = new Uint8Array( width * height * 4); // RGBA

    var cdata = new Uint8Array( width * height * 4); // RGBA

    for (var i = 0; i < data.length; i+=4)
    {

        var ind = i/4;
        var tx = ind%TEXTURE_SIZE;
        var ty = Math.floor(ind/TEXTURE_SIZE);

//==============================================================
        var color = 0.0;
        var amplitude = 1.0;
        var frequency = 1.0;
        var summ = 0.0;

        for (var j = 1; j <= OCTAVES; j++)
        {
            ///!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!

            summ += amplitude * Noise2D(tx, ty, (PIX_PER_CELL/frequency));
            amplitude *= 0.5;
            frequency *= 2;

            //if (summ > 1) summ = 1.0;
            //if (summ < -1) summ = -1.0;
            ///!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
        }
        
        color = Math.floor(((summ*0.5) + 0.5) * 255)%255;
       // if (color < 128) color += (128 - color) * 0.5;
        //console.log(color);
//==============================================================
//*
        if (summ < -0.2)
        {
            cdata[i] = 0;
            cdata[i+1] = 0;
            cdata[i+2] = color;
        } else
        if (summ < 0.5)
        {
            cdata[i] = 0;
            cdata[i+1] = (color*0.8);
            cdata[i+2] = (color*0.5)*0.8;

        } else
        {
            cdata[i] = color;
            cdata[i+1] = color;
            cdata[i+2] = color;            
        }
//*/
        cdata[i+3] = 255;

        data[i] = color;
        data[i+1] = color;
        data[i+2] = color;
        data[i+3] = 255;
    }

    if (texture != null) texture.dispose();
    texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
    texture.needsUpdate = true;

    if (colorTexture != null) colorTexture.dispose();
    colorTexture = new THREE.DataTexture(cdata, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
    colorTexture.needsUpdate = true;

    var x = center.x + 0 * Math.cos(0);
    var z = center.z + 0 * Math.sin(0);

    camera.position.set(x, N, z);

    camera.lookAt(center);
}