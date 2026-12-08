$(document).ready(function(){
	
	$('.slider-list').owlCarousel({
		center: true,
		items: 1,
		loop: true,
		margin: 0,
		autoplay: true,
	    autoplayTimeout: 8000,
	    autoplayHoverPause: true
	});
	
	
	$('.navigation-btn-no-index').click(function(){
		if($('.main-menu-no-index').css('display') == 'none'){
			$('.over').show();
			$('.main-menu-no-index').slideDown(300);
		}else{
			$('.over').hide();
			$('.main-menu-no-index').slideUp(300);
		}
	});
	
	$('.over').click(function(){
		$('.main-menu-no-index').slideUp(300);
		$(this).hide();
	});
	
	$('.page-menu .current-menu-item').parent('ul').parent('li').addClass('current-menu-ancestor');
	
	$('.page-menu .menu-item-has-children').click(function(){
		$('.page-menu .menu-item-has-children').removeClass('current-menu-item');
		$('.page-menu .menu-item-has-children').removeClass('current-menu-ancestor');
		$('.page-menu .page_item').removeClass('current-menu-item');
		$(this).addClass('current-menu-item');
	});
	
	if(window.location.pathname.search("news") == true){
		$('.main-menu ul li a[href="/news/"]').parent('li').addClass('current-menu-item');
	}else{
		$('.main-menu ul li a[href="/news/"]').parent('li').removeClass('current-menu-item');
	}

	
	if(window.location.pathname.search("about") == true){
		if(window.location.pathname.search("filialy") == true){
			$('.main-menu ul li a[href="/about/filialy/dom-muzej-yakutskaya-ssylka/"]').parent('li').addClass('current-menu-item');
			$('.main-menu ul li a[href="/about/"]').parent('li').removeClass('current-menu-item');
		} else {
			$('.main-menu ul li a[href="/about/"]').parent('li').addClass('current-menu-item');
		}
	}else{
		$('.main-menu ul li a[href="/about/"]').parent('li').removeClass('current-menu-item');
	}


	
	if(window.location.pathname.search("posetitelyu") == true){
		$('.main-menu ul li a[href="/posetitelyu/"]').parent('li').addClass('current-menu-item');
	}else{
		$('.main-menu ul li a[href="/posetitelyu/"]').parent('li').removeClass('current-menu-item');
	}
	
	if(window.location.pathname.search("ekspozitsii-vystavki") == true){
		$('.main-menu ul li a[href="/ekspozitsii-vystavki/"]').parent('li').addClass('current-menu-item');
	}else{
		$('.main-menu ul li a[href="/ekspozitsii-vystavki/"]').parent('li').removeClass('current-menu-item');
	}
	
	if(window.location.pathname.search("fondy") == true){
		$('.main-menu ul li a[href="/fondy/"]').parent('li').addClass('current-menu-item');
	}else{
		$('.main-menu ul li a[href="/fondy/"]').parent('li').removeClass('current-menu-item');
	}
	
	if(window.location.pathname.search("izdaniya") == true){
		$('.main-menu ul li a[href="/izdaniya/"]').parent('li').addClass('current-menu-item');
	}else{
		$('.main-menu ul li a[href="/izdaniya/"]').parent('li').removeClass('current-menu-item');
	}
	
	if(window.location.pathname.search("album") == true){
		$('.mainmenu ul li a[href="/album/"]').parent('li').addClass('current-menu-item');
	}else{
		$('.mainmenu ul li a[href="/album/"]').parent('li').removeClass('current-menu-item');
	}
});