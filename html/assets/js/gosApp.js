var app = angular.module('gosApp', ['ngCookies','ngSanitize','ngRoute']);

app.config(function($locationProvider) {
	// use the HTML5 History API
    $locationProvider.html5Mode({enabled: true, requireBase: false});
});

var COOKIE_NAME='token_id';
var COOKIE_FID='factura_id';
var COOKIE_PAGO_BIZUM='pago_bizum';
var COOKIE_LANG='locale';
var COOKIE_MENU_LLAMADAS='cmllamdas';
var glocale=null;

var odebug = null;

app.service_name='services';
app.service_esquema='jdbc.1';

app.service_name=sysconfig.service_name;
app.service_esquema=sysconfig.connection;

app.controller('globalmesaggeController', function($scope, $location)
{
	if($location.search().globalmesagge !== undefined)
	{
		$scope.globalmesagge = glocale[$location.search().globalmesagge];
	}
});

app.controller('localeCtrl', function ($scope, $cookies) {
    var blang =$cookies.get(COOKIE_LANG) || "";

    $scope.nombre_empresa=sysconfig.empresa;

    if (blang === "")
      blang = (navigator.language || navigator.userLanguage).toUpperCase();

    if ( "ES" === blang || "ES_ES" === blang  || "ES-ES" === blang ){
      $scope.locale=locale_es;
      $cookies.put(COOKIE_LANG, 'ES');
    }  else {
      if ("CA"=== blang || "CA_ES" === blang  || "CA-ES" === blang ){
        $scope.locale=locale_ca;
        $cookies.put(COOKIE_LANG, 'CA');
      } else {
        $scope.locale=locale_en;
        $cookies.put(COOKIE_LANG, 'EN');
      }
    }


    glocale = $scope.locale;

    $scope.localeHandle=function(selected){
      if (selected === 'ES')
        $scope.locale=locale_es;
      if (selected === 'EN')
        $scope.locale=locale_en;
      if (selected === 'CA')
        $scope.locale=locale_ca;

      glocale = $scope.locale;
      $cookies.put(COOKIE_LANG, selected);
    };
});


app.controller('sessionController', function ($scope, $cookies) {

  $scope.tienellamadas=false;
  $scope.loadData=function(){
    $scope.tienellamadas=$cookies.get(COOKIE_MENU_LLAMADAS) || false;
  }

  $scope.exitSession=function(){
    $cookies.remove(COOKIE_NAME);
  }
});


app.controller('homeController', function ($scope, $http, $cookies) {
  $scope.tienellamadas='';
  $scope.loadData=function(){
    $scope.tienellamadas='';
    if ( ! eval($cookies.get(COOKIE_MENU_LLAMADAS) || false) ){
      $scope.tienellamadas='disabled';
    }
  }
});


app.controller('loginCtrl',  function ($scope, $http, $cookies, $httpParamSerializer) {
  $scope.user='';
  $scope.pass='';
  $scope.message='';
  $scope.loading=false;

  $scope.login=function (){
      if ($scope.user.trim().length>0 && $scope.pass.trim().length>3 ){
        var blang =$cookies.get(COOKIE_LANG) || "ES";
        $scope.loading=true;
        $http({
            method  : 'POST',
            url     : app.service_name+'/login/'+app.service_esquema,
            data    : $httpParamSerializer({ user: $scope.user,
                        passwd: $scope.pass,
                        lang: blang }),
            headers : {'Content-Type': 'application/x-www-form-urlencoded'}
           }).then(function successCallback(response) {
              $scope.loading=false;
              $cookies.put(COOKIE_NAME,response.data.tokenid);
              $cookies.put(COOKIE_MENU_LLAMADAS, response.data.menullamadas || false);
              window.location.href="./home.html";
            }, function errorCallback(response) {
                $scope.loading=false;
                if (response.status === 401){
                  $scope.message = glocale.login_error_login;
                } else if (response.status === 500){
                   $scope.message = glocale.error_conexion;
                }else {
                   $scope.message = response.data || glocale.error_conexion;
                }
              });
      } else {
        $scope.message = glocale.login_error_login;
      }
  };
});


app.controller('recoveryCtrl',  function ($scope, $http) {
  $scope.dni=null;
  $scope.mail=null;
  $scope.ccc=null;
  $scope.imp=null;
  $scope.messages=[];
  $scope.visible=false;
  $scope.info=false;
  $scope.loading=false;

  $scope.mostrarFormularioSolicitud=function (){
    $scope.visible=true;
  }

  $scope.recoveryMail=function (){
    var valido = true;
    $scope.messages=[];

    if ($scope.dni == null || $scope.dni.trim().length ==0
          || !/^\s*\w*\s*$/.test($scope.dni)){
      $scope.messages.push(glocale.recovery_err_dni);
      valido = false;
    }
    if ($scope.mail == null || $scope.mail.trim().length ==0
          || !/^([a-zA-Z0-9_\.\-])+\@(([a-zA-Z0-9\-])+\.)+([a-zA-Z0-9]{2,4})+$/.test($scope.mail)){
      $scope.messages.push(glocale.recovery_err_mail);
      valido = false;
    }
    if ($scope.ccc != null && $scope.ccc.trim().length >0 && $scope.ccc.trim().length != 4){
      $scope.messages.push(glocale.recovery_err_ccc);
      valido = false;
    }
    if ($scope.imp == null || !/\d+\.\d{2}/.test($scope.imp)){
      $scope.messages.push(glocale.recovery_err_imp);
      valido = false;
    }
    if (valido){
        $scope.loading=true;
        $http({
            method  : 'POST',
            url     : app.service_name+'/recuperarPasswd/'+app.service_esquema,
            data    : { DNI: $scope.dni,
                        MAIL: $scope.mail,
                        CCC: $scope.ccc,
                        _LANG: glocale.id,
                        IMPORTE: $scope.imp
                      },
            headers : {'Content-Type': 'application/x-www-form-urlencoded'}
           }).then(function successCallback(response) {
             $scope.loading=false;
             if (response.data.error){
               $scope.messages=response.data.msgs;
             }else {
               $scope.info=true;
             }
            }, function errorCallback(response) {
                $scope.loading=false;
                if (response.status === 401){
                  $scope.messages.push(glocale.login_error_login);
                } else if (response.status === 500){
                   $scope.messages.push(glocale.error_conexion);
                }else {
                   $scope.messages.push(response.data || glocale.error_conexion);
                }
              });

    }

  };
});

app.controller('misDatosController', function ($scope, $http, $cookies, $location,$routeParams) {
  $scope.tokenId=$cookies.get(COOKIE_NAME) || "";
  $scope.passwd="";
  $scope.passwdre="";
  $scope.passwdold="";
  $scope.message=[];
  $scope.info="";
  $scope.loading=false;
  $scope.datosVincularTarjeta=null; 
  $scope.loadingDesvincularTarjeta=false;
  $scope.infoDesvincularTarjeta="";
  
  $scope.loadData=function (){
      $http({
          method  : 'GET',
          url     : app.service_name+'/clientes',
          headers    : { 'token_id': $scope.tokenId }
         }).then(function successCallback(response) {
            $scope.cliente = response.data;
            
            if($scope.cliente.puedeAsociarTarjeta || $scope.cliente.puedeModificarTarjeta)
            {
            	$http({
	                method	: 'GET',
	                url     : app.service_name+'/tarjeta/vincular',
	                headers	: { 'token_id': $scope.tokenId }
	               }).then(function successCallback(response) {
	            	   $scope.datosVincularTarjeta = response.data;
	                }, function errorCallback(response) {
	                	if (response.status === 401){
	                		document.location.href = 'index.html';
                        } else if (response.status === 500){
                            $scope.message.push(glocale.error_conexion);
	                    }else {
	                    	$scope.message.push(response.data || glocale.error_conexion);
	                    }
	                });
            }
          }, function errorCallback(response) {
              if (response.status === 401){
                document.location.href = 'index.html';
              } else if (response.status === 500){
                $scope.message.push(glocale.error_conexion);
              }else {
                $scope.message.push(response.data || glocale.error_conexion);
              }
          });
  };

  $scope.altaSuspension=function(ele){
    if (!!ele)
    location.href='suspension.html?paquete='+ele.codAbonado;
  };


  $scope.updatePasswd=function (){
    var valido=true;

    $scope.info="";
    $scope.message = [];
    if ($scope.passwdold== null || $scope.passwdold.trim().length == 0){
      $scope.message.push(glocale.misdatos_passwd_err_actual);
      valido = false;
    }
    if ($scope.passwd== null || $scope.passwd.trim().length <4){
      $scope.message.push(glocale.misdatos_passwd_err_nueva);
      valido = false;
    }
    if ($scope.passwdre== null || $scope.passwdre.trim().length <4){
      $scope.message.push(glocale.misdatos_passwd_err_repe);
      valido = false;
    }

    if (valido && $scope.passwd != $scope.passwdre){
      $scope.message.push(glocale.misdatos_passwd_err_not_eq);
      valido = false;
    }

    if (valido){
        $scope.loading=true;

        $http({
            method  : 'POST',
            url     : app.service_name+'/cambiarPasswd',
            data    : { PASSWD: $scope.passwd,
                        PASSWD_OLD: $scope.passwdold},
            headers    : {  'Content-Type': 'application/x-www-form-urlencoded',
                            'token_id': $scope.tokenId }
           }).then(function successCallback(response) {
              $scope.loading=false;
              if (response.data.error) {
                $scope.message=response.data.msgs;
              } else {
                $scope.info=glocale.misdatos_passwd_success;
                $scope.passwd="";
                $scope.passwdre="";
                $scope.passwdold="";
                $scope.message=[];
              }
            }, function errorCallback(response) {
                $scope.loading=false;
                if (response.status === 401){
                  document.location.href='index.html';
                } else if (response.status === 500){
                  $scope.message.push(glocale.error_conexion);
                }else {
                  $scope.message.push(response.data ||  glocale.error_conexion);
                }
              });
    }
  };
  
  $scope.vincularTarjeta=function(){
    form=$('#formVincularTarjeta')[0];
    form.action=$scope.datosVincularTarjeta.action;
    form.submit();
  };
  
  $scope.desvincularTarjeta=function(){
	  $scope.loadingDesvincularTarjeta = true;

      $http({
          method  : 'DELETE',
          url     : app.service_name + '/tarjeta/desvincular',
          headers : { 'token_id': $scope.tokenId }
         }).then(function successCallback(response) {
            $scope.loadingDesvincularTarjeta = false;
            $scope.cliente.puedeAsociarTarjeta = true;
        	$scope.cliente.puedeModificarTarjeta = false;
        	$scope.cliente.puedeDesvincularTarjeta = false;
        	$scope.infoDesvincularTarjeta = glocale.message_ok;
          }, function errorCallback(response) {
              $scope.loadingDesvincularTarjeta = false;
              
              if (response.status === 401){
                document.location.href = 'index.html';
              }else {
            	console.log(response.data);
            	$scope.infoDesvincularTarjeta = glocale.error_conexion;
              }
            });
  };
  
  //Check vincular tarjeta
  $scope.valicion_pago_tarjeta = (sysconfig.valicion_pago_tarjeta !== undefined && sysconfig.valicion_pago_tarjeta === true);
  $scope.checkedEnviar = !$scope.valicion_pago_tarjeta;
});

app.controller('suspensionController', function ($scope, $http, $cookies) {
  $scope.tokenId=$cookies.get(COOKIE_NAME) || "";
  $scope.messages= null;
  $scope.loading=false;

  $scope.loadData=function () {
    var anioInicio = new Date().getFullYear();
    var mesInicio= new Date().getMonth()+1;

    $scope.anios=[anioInicio, (anioInicio +1) ];

    if (mesInicio +1 <= 12 || anioInicio+1 <= $scope.anios[$scope.anios.length -1]) {
      if (mesInicio+1 >12) {
        mesInicio = 1;
        anioInicio++;
      } else {
        mesInicio++;
      }
    }

    var ultimodia = new Date(mesInicio, anioInicio,0).getDate();
    if (ultimodia - new Date().getDate()<5 ){
      if (mesInicio +1>12){
        mesInicio=1;
        anioInicio++;
      }else {
        mesInicio++;
      }
    }
/*    var mesFin= "";
    var anioFin =  null;

   if (mesInicio+1 > 12){
      mesFin = 1;
      anioFin = now +1;
    } else {
      mesFin = mesInicio +1;
      anioFin = anioInicio;
    }*/

    $scope.codAbonado=parseInt(location.href.substring(location.href.lastIndexOf('paquete=')+8));
    $scope.suspension={"mesInicio": mesInicio+"", "anioInicio": anioInicio+"", "mesFin": null, "anioFin": null };
  };

  $scope.handleMesInicio=function (){

    if ($scope.suspension.mesFin == null || $scope.suspension.mesFin.trim().length ==0
        || ($scope.suspension.mesFin != null && $scope.suspension.mesFin.trim().length >0  && $scope.suspension.anioFin != null && $scope.suspension.anioFin.trim().length>0
              && parseInt($scope.suspension.anioFin)<=parseInt($scope.suspension.anioInicio)  && parseInt($scope.suspension.mesFin)<=parseInt($scope.suspension.mesInicio)  ) ){
      var intvalue = parseInt($scope.suspension.mesInicio);

      if (intvalue +1 >12){
          if ( (parseInt($scope.suspension.anioInicio)+1) <= $scope.anios[$scope.anios.length -1]){
            $scope.suspension.mesFin = "1";
            $scope.suspension.anioFin = (parseInt($scope.suspension.anioInicio)+1)+"";
          }else{
            $scope.suspension.mesFin = $scope.suspension.mesInicio;
            $scope.suspension.anioFin = $scope.suspension.anioInicio;
          }
      } else {
            $scope.suspension.mesFin= ( intvalue +1 ) + "";
            $scope.suspension.anioFin= $scope.suspension.anioInicio;
      }
    }

  };

  $scope.handleMesFin=function (){
        if ($scope.suspension.mesFin ==null || $scope.suspension.mesFin.trim().length == 0) {
            $scope.suspension.anioFin = null;
        }else{
          if ($scope.suspension.anioFin == null || $scope.suspension.anioFin.trim().length==0){
            if (parseInt($scope.suspension.mesInicio) < parseInt($scope.suspension.mesFin)){
              $scope.suspension.anioFin =$scope.suspension.anioInicio ;
            }else {
              if ((parseInt($scope.suspension.anioInicio)+1) <= $scope.anios[$scope.anios.length -1]){
                $scope.suspension.anioFin = (parseInt($scope.suspension.anioInicio)+1)+ '';
              }else{
                $scope.suspension.anioFin = $scope.anios[$scope.anios.length -1] + '';
              }
            }
          }
        }
  };

  $scope.enviarSolicitud=function(){
    var fechaFin= null;
    var fechaIncio = null;


    if ($scope.suspension.mesFin !=null && $scope.suspension.mesFin.trim().length>0) {
      if (parseInt($scope.suspension.mesFin)<10){
          fechaFin = '01/0'+$scope.suspension.mesFin+'/'+$scope.suspension.anioFin ;
      }else {
          fechaFin = '01/'+$scope.suspension.mesFin+'/'+$scope.suspension.anioFin ;
      }
    }

    if (parseInt($scope.suspension.mesInicio)<10){
      fechaInicio = '01/0'+$scope.suspension.mesInicio+'/'+$scope.suspension.anioInicio;
    } else {
      fechaInicio = '01/'+$scope.suspension.mesInicio+'/'+$scope.suspension.anioInicio;
    }

    $scope.loading=true;
    $http({
        method  : 'POST',
        url     : app.service_name+'/solicitar_suspension',
        data    : { codAbonado: $scope.codAbonado,
                        fechaInicio: fechaInicio ,
                        fechaFin: fechaFin},
        headers    : { 'token_id': $scope.tokenId }
       }).then(function successCallback(response) {
          if (response.data.error){
            $scope.loading=false;
            $scope.messages=response.data.msgs;
          }else{
            window.location.href="./misdatos.html";
          }
        }, function errorCallback(response) {
            $scope.loading=false;
            if (response.status === 401){
              document.location.href='index.html';
            }else if (response.status === 400){
              $scope.messages = [glocale.error_bad_request];
			} else if (response.status === 500){
              $scope.messages = [glocale.error_conexion];
            }else {
              $scope.messages = [response.statusText ||  glocale.error_conexion];
            }
          });
  }
});


app.controller('facturasController', function ($scope, $http, $cookies) {
  $scope.tokenId=$cookies.get(COOKIE_NAME) || "";
  $scope.loadData=function (){
      $http({
          method  : 'GET',
          url     : app.service_name+'/facturas',
          headers    : { 'token_id': $scope.tokenId }
         }).then(function successCallback(response) {
            $scope.list=response.data;
          }, function errorCallback(response) {
              if (response.status === 401){
                document.location.href='index.html';
              } else if (response.status === 500){
                $scope.message = glocale.error_conexion;
              }else {
                $scope.message = response.data ||  glocale.error_conexion;
              }
            });
  };

  $scope.descargarFactura=function (item){

    var link = document.createElement("a");
    link.setAttribute( "download", item.numFactura+".PDF");
    link.setAttribute( "name", item.numFactura+".PDF");
    link.setAttribute( "type", "application/pdf");
    link.setAttribute( "target", "_blank");

    link.href = app.service_name+'/descarga-factura/'+item.id+'/'+$scope.tokenId+'/'+(item.numFactura.replace(new RegExp('/', 'g'),""))+".PDF";

    try {
      link.dispatchEvent(
        new MouseEvent("click", {
            "view": window,
            "bubbles": true,
            "cancelable": false
        }) );
    } catch(err) {
      var wf=  window.open("","_blank", "menubar=no,location=no,resizable=yes,scrollbars=no");
      wf.document.body.innerHTML="<iframe src=\""+link.href+"\" style=\"width:100%; height: 100%\">  </iframe>";
      wf = null;
    }
  };

  $scope.pagarFactura=function (factura, bizum){
    $cookies.put(COOKIE_FID, factura.id);
    $cookies.put(COOKIE_PAGO_BIZUM, bizum);
    document.location.href='./pagar_factura.html';
  };
});


app.controller('llamadasController', function ($scope, $http, $cookies) {
  $scope.tokenId=$cookies.get(COOKIE_NAME) || "";
  $scope.telefonos=[];
  $scope.telefonosSinFiltrar=[];
  $scope.periodos=[];
  $scope.stelef=null;
  $scope.sper="";
  $scope.resumen=[];
  $scope.detalle=[];
  $scope.bolsa=[];
  $scope.paquete;
  $scope.estadosTelefono=[];
  $scope.estadoTelefonoSeleccionado=null;
  $scope.loadData=function (){
	$scope.estadosTelefono=[
		{"label": $scope.locale["llamadas_telefono_estado_1"], "value": "1"},
		{"label": $scope.locale["llamadas_telefono_estado_2"], "value": "2"},
		{"label": $scope.locale["llamadas_telefono_estado_3"], "value": "3"},
	];
	$scope.estadoTelefonoSeleccionado="1";
	
	$http(
		{
			method  : 'GET',
			url     : app.service_name+'/telefonos',
			headers    : { 'token_id': $scope.tokenId }
		}
	).then(
		function successCallback(response) {
			$scope.telefonosSinFiltrar = response.data;
			
			$scope.filtrarTelefonos();
		},
		function errorCallback(response) {
			if (response.status === 401) {
				document.location.href = 'index.html';
			} else if (response.status === 500){
				alert(glocale.error_conexion);
			} else {
				alert(response.data ||  glocale.error_conexion);
			}
		}
	);
  };

  const ESTADO_TELEFONO_ACTIVO = "1";
  const ESTADO_TELEFONO_EN_BAJA = "2";
  const ESTADO_TELEFONO_TODO = "3";

  $scope.filtrarTelefonos=function () {
	if($scope.estadoTelefonoSeleccionado == ESTADO_TELEFONO_ACTIVO) {
		
		$scope.telefonos = [];
		
		$scope.telefonosSinFiltrar.forEach(function(element) {
			if(element.fecBaja === null) {
				$scope.telefonos.push(element);
			}
		});
	} else if($scope.estadoTelefonoSeleccionado == ESTADO_TELEFONO_EN_BAJA) {
		
		$scope.telefonos = [];
		
		$scope.telefonosSinFiltrar.forEach(function(element) {
			if(element.fecBaja !== null) {
				$scope.telefonos.push(element);
			}
	   });
	} else {
	   $scope.telefonos = $scope.telefonosSinFiltrar;
	}
	
	if ($scope.telefonos.length >= 1){
		$scope.stelef=$scope.telefonos[0].telefono;
		$scope.recuperarPeriodos($scope.telefonos[0].telefono);
	} else {
		$scope.stelef=null;
	}
  };

  $scope.recuperarPeriodos=function (telef){
      if (!!!telef || telef.trim().length==0){
        telef = $scope.stelef;
      }
      $http({
          method  : 'GET',
          url     : app.service_name+'/periodos/'+telef,
          headers    : { 'token_id': $scope.tokenId }
         }).then(function successCallback(response) {
            $scope.periodos=response.data;
            $scope.sper="";
          }, function errorCallback(response) {
              if (response.status === 401){
                document.location.href='index.html';
              } else if (response.status === 500){
                alert(glocale.error_conexion);
              }else {
                alert(response.data ||  glocale.error_conexion);
              }
            });
  };

  $scope.recuperarllamadas=function (){
      $http({
          method  : 'GET',
          url     : app.service_name+'/llamadas/'+$scope.stelef+'/periodo/'+$scope.sper,
          headers    : { 'token_id': $scope.tokenId,
          "Accept": "application/json;charset=utf-8",
         "Accept-Charset":"charset=utf-8" }
         }).then(function successCallback(response) {
            $scope.resumen=response.data.resumen;
            $scope.detalle=response.data.detalle;
            $scope.bolsa=response.data.bolsa;
            $scope.paquete=response.data.paquete;
          }, function errorCallback(response) {
              $scope.resumen=[];
              $scope.detalle=[];
              $scope.bolsa=[];
              $scope.paquete=null;
              if (response.status === 401){
                document.location.href='index.html';
              } else if (response.status === 500){
                alert(glocale.error_conexion);
              }else {
                alert(response.data ||  glocale.error_conexion);
              }
            });
  };


});


app.controller('pagoFacturaController', function ($scope, $http, $cookies) {
  $scope.tokenId=$cookies.get(COOKIE_NAME) || "";
  $scope.idFactura=$cookies.get(COOKIE_FID) || ""; //location.href.slice(location.href.lastIndexOf("/")+1);
  
  if($cookies.get(COOKIE_PAGO_BIZUM) == "true"){
	  $scope.endPoint='/pago_factura_bizum';
  }else{
	  $scope.endPoint='/pago_factura';
  }
	  
  $scope.factura=null;

  $scope.loadData=function (){
      $http({
          method  : 'GET',
          url     : app.service_name+$scope.endPoint+'/'+$scope.idFactura,
          headers    : { 'token_id': $scope.tokenId,
                         "Accept": "application/json;charset=utf-8",
                         "Accept-Charset":"charset=utf-8" },
          params: {tmp: new Date().getTime()}
         }).then(function successCallback(response) {
            $scope.factura=response.data;
          }, function errorCallback(response) {
              if (response.status === 401){
                document.location.href='index.html';
              } else if (response.status === 500){
                $scope.message = glocale.error_conexion;
              }else {
                $scope.message = response.data ||  glocale.error_conexion;
              }
            });
  };

  $scope.enviar=function(){
    form=$('form')[0];
    form.action=$scope.factura.datosPago.action;
    form.submit();
  };

  //Check enviar factura
  $scope.valicion_pago_tarjeta = (sysconfig.valicion_pago_tarjeta !== undefined && sysconfig.valicion_pago_tarjeta === true);
  $scope.checkedEnviar = !$scope.valicion_pago_tarjeta;
});
