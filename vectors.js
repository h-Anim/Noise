class Vector2 {
	constructor(x, y) {
		this.x = x;
		this.y = y;
	}

	dot(other) {
		return this.x*other.x + this.y*other.y;
	}
}

var BASE_VECTORS_COUNT = 64;

var constantVectors = generateConstantVectors(BASE_VECTORS_COUNT);

function generateConstantVectors(len)
{
    var constantVectors = [];

    for (var i = 0; i <= 360; i+= 360/len)
    {
        var x = Math.sin(i*Math.PI/180);
        var y = Math.cos(i*Math.PI/180);

        constantVectors.push(new Vector2(x, y));
    }

    return constantVectors;
}

function getConstantVector(i) 
{
	
	var ind = i % constantVectors.length;

	return constantVectors[ind];
}
